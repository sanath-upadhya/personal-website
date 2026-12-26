/* Client-side Signal Double Ratchet visualizer using native Web Crypto (ECDH P-256 + HKDF + AES-GCM). */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  if (!$('alice-form') || !$('bob-form') || !window.crypto || !window.crypto.subtle) return;

  const enc = new TextEncoder();
  const dec = new TextDecoder();

  function toHex(buf, len = 6) {
    return Array.from(new Uint8Array(buf)).slice(0, len).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function escHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function genDH() {
    return crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  }

  async function pubHex(pubKey) {
    const raw = await crypto.subtle.exportKey('raw', pubKey);
    return toHex(raw.slice(-8), 6);
  }

  async function dhSecret(privKey, peerPubKey) {
    return crypto.subtle.deriveBits({ name: 'ECDH', public: peerPubKey }, privKey, 256);
  }

  async function kdf(keyBytes, infoStr) {
    const base = await crypto.subtle.importKey('raw', keyBytes, 'HKDF', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: enc.encode(infoStr) },
      base,
      512
    );
    return [bits.slice(0, 32), bits.slice(32, 64)];
  }

  async function aesEncrypt(keyBytes, plaintext) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['encrypt']);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plaintext));
    return { iv, ct };
  }

  async function aesDecrypt(keyBytes, iv, ct) {
    const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    return dec.decode(pt);
  }

  let alice;
  let bob;
  let eve;
  let wirePackets;
  let manualHold = false;
  let pktSeq = 1;

  async function initSession() {
    const aDH = await genDH();
    const bDH = await genDH();
    const dh0 = await dhSecret(aDH.privateKey, bDH.publicKey);
    const [rk1, ckA] = await kdf(dh0, 'init-root');

    alice = {
      name: 'Alice', rk: rk1, dh: aDH, peerPub: bDH.publicKey,
      sendCK: ckA, recvCK: null, sendN: 0, recvN: 0, epoch: 1,
      skipped: new Map(), lastMK: '—', chat: []
    };
    bob = {
      name: 'Bob', rk: rk1, dh: bDH, peerPub: aDH.publicKey,
      sendCK: null, recvCK: ckA, sendN: 0, recvN: 0, epoch: 1,
      skipped: new Map(), lastMK: '—', chat: []
    };
    eve = { stolenCK: null, stolenEpoch: null, stolenN: 0, compromised: false };
    wirePackets = [];
    pktSeq = 1;

    $('guide-status').textContent = 'Fresh ECDH P-256 session established. Send a message from Alice.';
    await render();
  }

  async function dhRatchetOnSend(sender) {
    sender.dh = await genDH();
    const secret = await dhSecret(sender.dh.privateKey, sender.peerPub);
    const [newRK, newSendCK] = await kdf(secret, 'dh-ratchet-' + toHex(sender.rk, 8));
    sender.rk = newRK;
    sender.sendCK = newSendCK;
    sender.sendN = 0;
    sender.epoch += 1;
  }

  async function dhRatchetOnRecv(receiver, senderPub) {
    receiver.peerPub = senderPub;
    const secret = await dhSecret(receiver.dh.privateKey, senderPub);
    const [newRK, newRecvCK] = await kdf(secret, 'dh-ratchet-' + toHex(receiver.rk, 8));
    receiver.rk = newRK;
    receiver.recvCK = newRecvCK;
    receiver.recvN = 0;
    receiver.sendCK = null;
    receiver.epoch += 1;
  }

  async function sendMessage(fromName, text) {
    if (!text.trim()) return;
    const sender = fromName === 'Alice' ? alice : bob;
    const receiver = fromName === 'Alice' ? bob : alice;

    let didDHRatchet = false;
    if (!sender.sendCK) {
      await dhRatchetOnSend(sender);
      didDHRatchet = true;
    }

    const [nextCK, msgKey] = await kdf(sender.sendCK, 'msg-' + sender.sendN);
    const msgN = sender.sendN++;
    sender.sendCK = nextCK;
    sender.lastMK = toHex(msgKey, 6);

    const { iv, ct } = await aesEncrypt(msgKey, text);
    const pubId = await pubHex(sender.dh.publicKey);

    let evePlain = null;
    if (eve.stolenCK && fromName === 'Alice' && sender.epoch === eve.stolenEpoch && msgN >= eve.stolenN) {
      let tmpCK = eve.stolenCK;
      let tmpMK = null;
      for (let k = eve.stolenN; k <= msgN; k++) {
        [tmpCK, tmpMK] = await kdf(tmpCK, 'msg-' + k);
      }
      eve.stolenCK = tmpCK;
      eve.stolenN = msgN + 1;
      try { evePlain = await aesDecrypt(tmpMK, iv, ct); } catch (_) {}
    } else if (eve.compromised && didDHRatchet) {
      eve.compromised = false;
      eve.stolenCK = null;
      $('guide-status').textContent = 'DH Ratchet fired. New ECDH entropy healed the session — Eve is locked out again.';
    }

    sender.chat.push({ dir: 'sent', text, meta: `Epoch #${sender.epoch} · Msg #${msgN} · MK ${sender.lastMK}` });

    const pkt = {
      id: pktSeq++,
      from: fromName,
      to: receiver.name,
      epoch: sender.epoch,
      n: msgN,
      senderPub: sender.dh.publicKey,
      pubId,
      iv,
      ct,
      ctHex: toHex(ct, 18),
      delivered: false,
      dropped: false,
      evePlain
    };
    wirePackets.unshift(pkt);

    if (!manualHold) {
      await deliverPacket(pkt.id);
    } else {
      $('guide-status').textContent = `Packet #${pkt.id} held on the wire. Send another message, then deliver out of order.`;
      await render();
    }
  }

  async function deliverPacket(id) {
    const pkt = wirePackets.find((p) => p.id === id);
    if (!pkt || pkt.delivered || pkt.dropped) return;
    const receiver = pkt.to === 'Alice' ? alice : bob;

    const curPeerHex = await pubHex(receiver.peerPub);
    if (pkt.pubId !== curPeerHex) {
      await dhRatchetOnRecv(receiver, pkt.senderPub);
    }

    const skipKey = `${pkt.pubId}:${pkt.n}`;
    let msgKey;
    if (receiver.skipped.has(skipKey)) {
      msgKey = receiver.skipped.get(skipKey);
      receiver.skipped.delete(skipKey);
    } else {
      while (receiver.recvN < pkt.n) {
        const [nextCK, skippedMK] = await kdf(receiver.recvCK, 'msg-' + receiver.recvN);
        receiver.skipped.set(`${pkt.pubId}:${receiver.recvN}`, skippedMK);
        receiver.recvCK = nextCK;
        receiver.recvN++;
      }
      const [nextCK, mk] = await kdf(receiver.recvCK, 'msg-' + receiver.recvN);
      receiver.recvCK = nextCK;
      receiver.recvN++;
      msgKey = mk;
    }

    const plain = await aesDecrypt(msgKey, pkt.iv, pkt.ct);
    receiver.lastMK = toHex(msgKey, 6);
    receiver.chat.push({
      dir: 'recv',
      text: plain,
      meta: `Decrypted · Epoch #${pkt.epoch} · Msg #${pkt.n}${receiver.skipped.size ? ` · ${receiver.skipped.size} skipped cached` : ''}`
    });
    pkt.delivered = true;
    await render();
  }

  async function render() {
    $('a-rk').textContent = toHex(alice.rk, 6);
    $('a-dh').textContent = await pubHex(alice.dh.publicKey);
    $('a-ck').textContent = alice.sendCK ? toHex(alice.sendCK, 6) : 'awaiting send';
    $('a-mk').textContent = alice.lastMK;
    $('alice-badge').textContent = `DH Epoch #${alice.epoch}`;

    $('b-rk').textContent = toHex(bob.rk, 6);
    $('b-dh').textContent = await pubHex(bob.dh.publicKey);
    $('b-ck').textContent = bob.sendCK ? toHex(bob.sendCK, 6) : 'awaiting send';
    $('b-mk').textContent = bob.lastMK;
    $('bob-badge').textContent = `DH Epoch #${bob.epoch}`;

    $('eve-badge').textContent = eve.compromised ? 'Eve: COMPROMISED ALICE CK' : 'Eve: Blind';
    $('eve-badge').className = 'lab-badge ' + (eve.compromised ? 'compromised' : 'healed');

    const renderChat = (el, list) => {
      el.innerHTML = list.length
        ? list.map((m) => `<div class="lab-msg ${m.dir}"><div>${escHtml(m.text)}</div><div class="lab-msg-meta">${escHtml(m.meta)}</div></div>`).join('')
        : '<div style="color:var(--soft);opacity:.7;font-size:13px">No messages yet.</div>';
      el.scrollTop = el.scrollHeight;
    };
    renderChat($('alice-chat'), alice.chat);
    renderChat($('bob-chat'), bob.chat);

    $('wire-list').innerHTML = wirePackets.length
      ? wirePackets.map((p) => `
          <div class="lab-pkt${!p.delivered && !p.dropped ? ' in-flight' : ''}${p.evePlain ? ' eve-cracked' : ''}">
            <div class="lab-pkt-head">
              <span class="lab-pkt-dir">#${p.id} ${p.from} → ${p.to} (Msg #${p.n})</span>
              <span class="lab-badge">${p.dropped ? 'DROPPED' : p.delivered ? 'DELIVERED' : 'HELD ON WIRE'}</span>
            </div>
            <div class="lab-pkt-ct">AES-GCM ct: ${p.ctHex}…</div>
            <div class="lab-eve-box ${p.evePlain ? 'cracked' : 'safe'}">
              ${p.evePlain ? `Eve decrypted: "${escHtml(p.evePlain)}"` : 'Eve sees opaque ciphertext only'}
            </div>
            ${
              !p.delivered && !p.dropped
                ? `<div class="lab-pkt-actions">
                    <button class="lab-mini-btn deliver" type="button" data-act="deliver" data-id="${p.id}">Deliver Now</button>
                    <button class="lab-mini-btn" type="button" data-act="drop" data-id="${p.id}">Drop Packet</button>
                  </div>`
                : ''
            }
          </div>`).join('')
      : '<div style="color:var(--soft);opacity:.7;font-size:13px">Wire is quiet. Send a message from Alice or Bob to inspect encrypted packets.</div>';
  }

  $('alice-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = $('alice-inp').value;
    $('alice-inp').value = '';
    sendMessage('Alice', val);
  });

  $('bob-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = $('bob-inp').value;
    $('bob-inp').value = '';
    sendMessage('Bob', val);
  });

  $('wire-list').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const id = +btn.dataset.id;
    if (btn.dataset.act === 'deliver') deliverPacket(id);
    if (btn.dataset.act === 'drop') {
      const p = wirePackets.find((x) => x.id === id);
      if (p) { p.dropped = true; render(); }
    }
  });

  $('btn-hold-mode').addEventListener('click', () => {
    manualHold = !manualHold;
    $('btn-hold-mode').textContent = `Wire Delivery: ${manualHold ? 'Manual Hold' : 'Auto'}`;
    $('btn-hold-mode').className = manualHold ? 'lab-btn gold' : 'lab-btn';
  });

  $('btn-compromise').addEventListener('click', () => {
    if (!alice.sendCK) {
      $('guide-status').textContent = 'Have Alice send 1 message first so she has an active sending chain key to steal.';
      return;
    }
    eve.stolenCK = alice.sendCK;
    eve.stolenEpoch = alice.epoch;
    eve.stolenN = alice.sendN;
    eve.compromised = true;
    $('guide-status').textContent = 'Eve stole Alice’s current Chain Key. Send from Alice (Eve reads it), then reply from Bob to heal.';
    render();
  });

  $('btn-reset').addEventListener('click', initSession);

  initSession();
})();
