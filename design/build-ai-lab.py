#!/usr/bin/env python3
"""Builds the data on /ai-lab/ from real lab runs of the agents in sanath-upadhya/ai-agents.

The runs come from ai-agents' lab/run-all.sh, run on my Mac. Each run folder has a run.json,
progress.log (timestamped steps) and stdout.txt (what the agent printed). Nothing on the page is
made up: every number, step and answer is read from those files.

    git -C ai-agents worktree add /tmp/lab-eval  <commit with the eval results>
    git -C ai-agents worktree add /tmp/lab-tip   <commit with the agent results>
    python3 design/build-ai-lab.py --eval /tmp/lab-eval/lab-runs/2026-12-26 \
        --agents /tmp/lab-tip/lab-runs/2026-12-26 --eval-commit <sha> --agents-commit <sha>

It rewrites the blocks between <!-- ail:NAME --> and <!-- /ail:NAME --> in
public/ai-lab/index.html, and writes public/ai-lab/runs/*.json (one per agent run, fetched when a
visitor opens that run) and public/ai-lab/graphs.json (the swarm timings for the graph replay).
"""
import argparse, datetime, html, json, pathlib, re, statistics

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = ROOT / 'public' / 'ai-lab' / 'index.html'
OUT = ROOT / 'public' / 'ai-lab'
REPO = 'https://github.com/sanath-upadhya/ai-agents'

MODELS = [  # tag, folder, name, what it is (sizes from ollama list on the Mac)
    ('qwen3.8:27b', 'qwen3.8_27b', 'Qwen 3.8 27B', '27B, 19 GB'),
    ('nemotron-cascade3', 'nemotron-cascade3', 'Nemotron Cascade 3', '30B with 3B active, 18 GB, community build'),
    ('qwen3.5:9b', 'qwen3.5_9b', 'Qwen 3.5 9B', '9B, 7.6 GB'),
    ('lfm2.5:8b', 'lfm2.5_8b', 'LFM 2.5 8B', '8B, 5.2 GB'),
]
AGENTS = [  # run folder, name, what it was asked
    ('pr-reviewer', 'PR reviewer', 'Review Hold\u2019em PR #107'),
    ('pr-review-swarm', 'PR review swarm', 'Four specialists and a lead review Hold\u2019em PR #107'),
    ('research-openai', 'Research swarm: OpenAI', 'Interview notes on OpenAI from the web'),
    ('research-anthropic', 'Research swarm: Anthropic', 'Interview notes on Anthropic from the web'),
    ('incident-triage', 'Incident triage', 'Find the cause of a Hold\u2019em 5xx alert in sample logs'),
    ('test-writer', 'Test writer', 'Write passing JUnit tests for a sample PriceCalculator'),
    ('dependency-upgrader', 'Dependency upgrader', 'Move a sample project to Guava 33.8.0'),
    ('docs-sync', 'Docs sync', 'Fix the docs a sample code change made out of date'),
    ('codebase-qa', 'Codebase Q&A', 'Where is the asura wave timer handled in Churn of Ages?'),
    ('release-notes', 'Release notes', 'Notes for Churn of Ages since v0.4.0'),
]
BUGS = {  # planted issue id -> short name (from model-eval/cases/*/case.json summaries)
    'n-plus-one': ('Query inside a loop', 'performance'),
    'boxed-compare': ('== on two Long objects', 'logic'),
    'missing-auth': ('Endpoint skips the access check', 'security'),
    'reader-leak': ('File reader not closed', 'resource leak'),
    'foreach-async': ('forEach(async) reports success early', 'async'),
    'query-injection': ('User text in a MongoDB query', 'security'),
    'save-overwrites': ('save() wipes the stored document', 'data loss'),
    'optional-get': ('Optional.get() on an empty lookup', 'null handling'),
    'off-by-one': ('Page one skipped', 'logic'),
    'unsafe-map': ('HashMap shared by threads', 'concurrency'),
    'hardcoded-key': ('API key in the source', 'security'),
    'key-in-logs': ('Same key written to the logs', 'security'),
}
OUTPUT_LIMIT = 7000
STAMP = re.compile(r'^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}) ?(.*)$')


def esc(s):
    return html.escape(str(s), quote=True)


def clean(text):
    """Drop the Mac's folder names; scrub-check already turned /Users/<name> into ~."""
    text = text.replace('~/Desktop/Claude Code Projects/', '~/')
    text = re.sub(r'/Users/[^/\s"]+', '~', text)
    return text


def mins(seconds):
    seconds = round(seconds)
    if seconds < 60:
        return f'{seconds} s'
    m, s = divmod(seconds, 60)
    if m >= 60:
        h, m = divmod(m, 60)
        return f'{h} h {m} min'
    return f'{m} min {s:02d} s'


def steps_of(log):
    steps, t0 = [], None
    for line in log.read_text(errors='replace').splitlines() if log.exists() else []:
        m = STAMP.match(line)
        if not m:
            continue
        t = datetime.datetime.fromisoformat(m.group(1))
        t0 = t0 or t
        text = clean(m.group(2).rstrip())
        if text:
            steps.append([round((t - t0).total_seconds(), 1), text])
    return steps


def stamps(log):
    out = []
    for line in log.read_text(errors='replace').splitlines() if log.exists() else []:
        m = STAMP.match(line)
        if m:
            out.append((datetime.datetime.fromisoformat(m.group(1)), m.group(2)))
    return out


# ---------- eval leaderboard ----------

def load_eval(folder):
    rows = []
    for tag, sub, name, what in MODELS:
        f = folder / 'model-eval' / sub / 'results.json'
        d = json.loads(f.read_text())
        rows.append((tag, sub, name, what, d, False))
    f = folder / 'model-eval-no-think' / 'qwen3.8_27b' / 'results.json'
    if f.exists():
        rows.append(('qwen3.8:27b', 'qwen3.8_27b', 'Qwen 3.8 27B, thinking off', '27B, 19 GB, one run each',
                     json.loads(f.read_text()), True))
    return rows


def board_html(rows):
    main = [r for r in rows if not r[5]]
    main.sort(key=lambda r: -r[4]['models'][0]['f1'])
    extra = [r for r in rows if r[5]]
    head = ('<thead><tr><th scope="col">Model</th><th scope="col">Overall (F1)</th><th scope="col">Bugs caught</th>'
            '<th scope="col">Findings that were real</th><th scope="col">False alarms per clean PR</th>'
            '<th scope="col">Median review</th><th scope="col">Writing speed</th></tr></thead>')
    body, cards = [], []
    for i, (tag, sub, name, what, d, nothink) in enumerate(main + extra):
        m = d['models'][0]
        f1 = m['f1']
        failed = f'<small>{m["failedReviews"]} of {m["reviews"]} answers unreadable</small>' if m['failedReviews'] else ''
        cls = ' class="ail-extra"' if nothink else ''
        rank = '' if nothink else f'<span class="ail-rank">{i + 1:02d}</span>'
        body.append(
            f'<tr{cls}><th scope="row">{rank}<b>{esc(name)}</b><span>{esc(what)}</span></th>'
            f'<td><b>{f1:.2f}</b><span class="ail-bar" aria-hidden="true"><i style="width:{f1 * 100:.0f}%"></i></span></td>'
            f'<td>{m["recall"] * 100:.0f}%<small>{m["caught"]} of {m["planted"]}</small>{failed}</td>'
            f'<td>{m["precision"] * 100:.0f}%</td>'
            f'<td>{m["falseAlarmsPerCleanReview"]:.2f}<small>{m["falseAlarmsOnClean"]} in {m["cleanReviews"]} reviews</small></td>'
            f'<td>{mins(m["medianReviewMillis"] / 1000)}</td>'
            f'<td>{m["medianTokensPerSecond"]:.0f} tokens/s</td></tr>')
        cards.append(
            f'<li{cls}><p class="ail-cardhead">{rank}<b>{esc(name)}</b></p><p class="ail-cardsub">{esc(what)}</p>'
            f'<dl><div><dt>Overall (F1)</dt><dd>{f1:.2f}</dd></div>'
            f'<div><dt>Bugs caught</dt><dd>{m["recall"] * 100:.0f}% <small>{m["caught"]} of {m["planted"]}</small></dd></div>'
            f'<div><dt>Findings that were real</dt><dd>{m["precision"] * 100:.0f}%</dd></div>'
            f'<div><dt>False alarms per clean PR</dt><dd>{m["falseAlarmsPerCleanReview"]:.2f}</dd></div>'
            f'<div><dt>Median review</dt><dd>{mins(m["medianReviewMillis"] / 1000)}</dd></div>'
            f'<div><dt>Writing speed</dt><dd>{m["medianTokensPerSecond"]:.0f} tokens/s</dd></div></dl></li>')
    return (f'<div class="ail-tablewrap"><table class="ail-board">{head}<tbody>{"".join(body)}</tbody></table></div>'
            f'<ul class="ail-cards">{"".join(cards)}</ul>')


def bugs_html(rows):
    main = [r for r in rows if not r[5]]
    head = ''.join(f'<span>{esc(r[2])}</span>' for r in main)
    lines = [f'<div class="ail-bugrow ail-bughead" aria-hidden="true"><span>Planted bug</span>{head}</div>']
    for bug, (label, cat) in BUGS.items():
        cells = []
        for tag, sub, name, what, d, _ in main:
            runs = {}
            for rv in d['reviews']:
                expected = set(rv.get('caught', [])) | set(rv.get('missed', []))
                if bug in expected:
                    runs[rv['run']] = bug in rv.get('caught', [])
            dots = ''.join('<i class="hit"></i>' if runs.get(n) else '<i></i>' for n in sorted(runs))
            hit = sum(runs.values())
            cells.append(f'<span class="ail-dots" role="img" aria-label="{esc(name)}: found {hit} of {len(runs)}">{dots}</span>')
        lines.append(f'<div class="ail-bugrow"><span>{esc(label)}<span class="ail-cat">{esc(cat)}</span></span>{"".join(cells)}</div>')
    return ''.join(lines)


# ---------- agent runs ----------

def run_status(folder, agent, run):
    """What the visitor sees for a run. 'done' only says the agent finished and saved an answer."""
    result, note = run['result'], run.get('note') or ''
    out = (folder / 'stdout.txt').read_text(errors='replace') if (folder / 'stdout.txt').exists() else ''
    if result == 'skipped':
        return 'skipped', 'Skipped: the model didn\u2019t call a tool in the setup check'
    if agent.startswith('research') and '0 checked facts from 0 pages' in out:
        return 'empty', 'Finished, but no web pages could be read, so the notes are empty'
    if agent == 'pr-review-swarm' and result == 'failed' and 'answered in an unexpected format' in out:
        return 'failed', 'One specialist answered in plain text instead of JSON, so its part was lost'
    if result == 'failed':
        if run.get('exit_code') == 3:
            return 'failed', 'The model stopped using its tools and never handed in a report'
        if agent == 'test-writer':
            return 'failed', 'Used all 30 turns without a test file that passed'
        if agent == 'dependency-upgrader':
            return 'failed', 'The build still failed after 5 rounds of fixes'
        return 'failed', note or 'Failed'
    return 'done', 'Finished and saved its answer'


def load_runs(agents_dir, eval_dir, agents_commit, eval_commit):
    runs = {}
    skipped = set()  # runs the script skipped leave no folder, only a row in summary.tsv
    if (agents_dir / 'summary.tsv').exists():
        for line in (agents_dir / 'summary.tsv').read_text().splitlines():
            f = line.split('\t')
            if len(f) >= 3 and f[2] == 'skipped':
                skipped.add((f[0], f[1]))
    for agent, aname, task in AGENTS:
        for tag, sub, mname, _ in MODELS:
            folder = agents_dir / agent / sub
            if not (folder / 'run.json').exists():
                if (agent, tag) in skipped:
                    runs[(agent, sub)] = {'agent': aname, 'task': task, 'model': mname, 'tag': tag, 'status': 'skipped',
                                          'note': 'Skipped: the model didn\u2019t call a tool in the setup check',
                                          'seconds': 0}
                continue
            run = json.loads((folder / 'run.json').read_text())
            status, note = run_status(folder, agent, run)
            out = clean((folder / 'stdout.txt').read_text(errors='replace')) if (folder / 'stdout.txt').exists() else ''
            out = out.strip()
            cut = len(out) > OUTPUT_LIMIT
            if cut:
                out = out[:OUTPUT_LIMIT].rsplit('\n', 1)[0]
            runs[(agent, sub)] = {
                'agent': aname, 'task': task, 'model': mname, 'tag': tag, 'status': status, 'note': note,
                'seconds': round(run.get('seconds') or 0, 1),
                'started': run.get('started'),
                'steps': steps_of(folder / 'progress.log'),
                'output': out, 'cut': cut,
                'source': f'{REPO}/tree/{agents_commit}/lab-runs/{agents_dir.name}/{agent}/{sub}',
            }
    return runs


def runs_html(runs):
    head = ''.join(f'<th scope="col">{esc(m[2])}</th>' for m in MODELS)
    body = []
    label = {'done': 'Finished', 'failed': 'Failed', 'skipped': 'Skipped', 'empty': 'Empty'}
    for agent, aname, task in AGENTS:
        cells = []
        for tag, sub, mname, _ in MODELS:
            r = runs.get((agent, sub))
            if not r:
                cells.append(f'<td data-model="{esc(mname)}">\u2013</td>')
                continue
            time = '' if r['status'] == 'skipped' else f'<small>{mins(r["seconds"])}</small>'
            inner = f'<span class="ail-state ail-{r["status"]}">{label[r["status"]]}</span>{time}'
            if r['status'] == 'skipped':
                cells.append(f'<td data-model="{esc(mname)}" title="{esc(r["note"])}">{inner}</td>')
            else:
                cells.append(f'<td data-model="{esc(mname)}"><a class="ail-run" href="{esc(r["source"])}" data-run="{agent}--{sub}" '
                             f'aria-label="{esc(aname)} on {esc(mname)}: {label[r["status"]]}, {mins(r["seconds"])}">{inner}</a></td>')
        body.append(f'<tr><th scope="row"><b>{esc(aname)}</b><span>{esc(task)}</span></th>{"".join(cells)}</tr>')
    cards = []
    for agent, aname, task in AGENTS:
        items = []
        for tag, sub, mname, _ in MODELS:
            r = runs.get((agent, sub))
            if not r:
                continue
            time = '' if r['status'] == 'skipped' else f'<small>{mins(r["seconds"])}</small>'
            inner = f'<span class="ail-state ail-{r["status"]}">{label[r["status"]]}</span>{time}'
            if r['status'] != 'skipped':
                inner = (f'<a class="ail-run" href="{esc(r["source"])}" data-run="{agent}--{sub}" '
                         f'aria-label="{esc(aname)} on {esc(mname)}: {label[r["status"]]}, {mins(r["seconds"])}">{inner}</a>')
            items.append(f'<li><span>{esc(mname)}</span>{inner}</li>')
        cards.append(f'<li><b>{esc(aname)}</b><p>{esc(task)}</p><ul>{"".join(items)}</ul></li>')
    return (f'<div class="ail-tablewrap ail-matrixwrap"><table class="ail-matrix"><thead><tr><th scope="col">Agent</th>{head}</tr></thead>'
            f'<tbody>{"".join(body)}</tbody></table></div><ul class="ail-runcards">{"".join(cards)}</ul>')


# ---------- swarm graphs ----------

def swarm_review(folder):
    st = stamps(folder / 'progress.log')
    if not st:
        return None
    t0 = st[0][0]
    rel = lambda t: round((t - t0).total_seconds(), 1)
    out = (folder / 'stdout.txt').read_text(errors='replace')
    nodes = [{'id': 'read', 'label': 'Read the PR', 'start': 0, 'end': None, 'detail': ''}]
    cur = None
    for t, text in st:
        size = re.match(r'(\d+) changed lines', text)
        if size:
            nodes[0]['detail'] = f'{size.group(1)} changed lines'
        m = re.match(r'\[(\d)/\d\] (\w[\w ]*?) agent', text)
        if m:
            if nodes[0]['end'] is None:
                nodes[0]['end'] = rel(t)
            name = m.group(2)
            cur = {'id': name.lower().split()[0], 'label': name, 'start': rel(t), 'end': None, 'detail': ''}
            nodes.append(cur)
            continue
        if text.startswith('Lead agent'):
            cur = {'id': 'lead', 'label': 'Lead agent', 'start': rel(t), 'end': None, 'detail': ''}
            nodes.append(cur)
            continue
        m = re.match(r'\s*done in (\d+) s(?:, (\d+) findings)?', text)
        if m and cur:
            cur['end'] = rel(t)
            if m.group(2) is not None:
                cur['detail'] = f'{m.group(2)} finding' + ('' if m.group(2) == '1' else 's')
            if cur['id'] != 'lead' and f'{cur["label"]} (1 piece failed)' in out:
                cur['detail'] = 'answer in wrong format'
                cur['bad'] = True
            cur = None
    v = re.search(r'\*\*Verdict: ([^*]+)\*\*', out)
    end = rel(st[-1][0])
    nodes.append({'id': 'out', 'label': 'Verdict', 'start': end, 'end': end,
                  'detail': v.group(1).strip() if v else 'no verdict'})
    lead = next((n for n in nodes if n['id'] == 'lead'), None)
    if lead:
        kept = re.findall(r'^\| (Security|Performance|Test coverage|Correctness)[^|]*\| (\d+) \| (\d+) \|', out, re.M)
        lead['detail'] = f'kept {sum(int(k[2]) for k in kept)} of {sum(int(k[1]) for k in kept)}' if kept else ''
    return {'total': end, 'nodes': nodes}


def swarm_research(folder):
    st = stamps(folder / 'progress.log')
    if not st:
        return None
    t0 = st[0][0]
    rel = lambda t: round((t - t0).total_seconds(), 1)
    nodes, cur = [], None
    for t, text in st:
        if text.startswith('Planner:'):
            cur = {'id': 'plan', 'label': 'Planner', 'start': rel(t), 'end': None, 'detail': ''}
            nodes.append(cur)
        elif cur and cur['id'] == 'plan' and cur['end'] is None and re.match(r'\s+(1\.|Using the built-in)', text):
            cur['end'] = rel(t)
            cur['detail'] = 'used built-in questions' if 'built-in' in text else '6 questions'
            if 'built-in' in text:
                cur['bad'] = True
        m = re.match(r'Search agent (\d): (.*)\.\.\.$', text)
        if m:
            cur = {'id': f's{m.group(1)}', 'label': m.group(2), 'start': rel(t), 'end': None, 'detail': ''}
            nodes.append(cur)
            continue
        m = re.match(r'\s+.*: read (\d+) pages, kept (\d+) facts, dropped (\d+)', text)
        if m and cur and re.fullmatch(r's\d+', cur['id']):
            cur['end'] = rel(t)
            cur['detail'] = f'{m.group(2)} fact{"" if m.group(2) == "1" else "s"} from {m.group(1)} page{"" if m.group(1) == "1" else "s"}'
            if m.group(1) == '0':
                cur['bad'] = True
            continue
        m = re.match(r'Writer: turning (\d+) checked facts', text)
        if m:
            cur = {'id': 'write', 'label': 'Writer', 'start': rel(t), 'end': None, 'detail': f'{m.group(1)} facts in'}
            nodes.append(cur)
        if text.startswith('Saved the notes') and cur and cur['id'] == 'write':
            cur['end'] = rel(t)
    end = rel(st[-1][0])
    for n in nodes:
        if n['end'] is None:
            n['end'] = end
    return {'total': end, 'nodes': nodes}


def graphs(agents_dir):
    data = {}
    for key, fn in (('pr-review-swarm', swarm_review), ('research-openai', swarm_research),
                    ('research-anthropic', swarm_research)):
        data[key] = {}
        for tag, sub, name, _ in MODELS:
            folder = agents_dir / key / sub
            if (folder / 'progress.log').exists():
                g = fn(folder)
                if g:
                    data[key][sub] = dict(g, model=name)
    return data


def graph_tables(data):
    """The same timings as a table, for anyone without the animation."""
    parts = []
    names = {'pr-review-swarm': 'PR review swarm on Hold\u2019em PR #107',
             'research-openai': 'Research swarm on OpenAI', 'research-anthropic': 'Research swarm on Anthropic'}
    for key, per in data.items():
        head = ''.join(f'<th scope="col">{esc(g["model"])}</th>' for g in per.values())
        labels = []
        for g in per.values():
            for n in g['nodes']:
                if n['id'] not in [l[0] for l in labels] and n['id'] != 'out':
                    labels.append((n['id'], f'Search agent {n["id"][1:]}' if re.fullmatch(r's\d+', n['id']) else n['label']))
        rows = []
        for nid, label in labels + [('total', 'Whole run')]:
            cells = []
            for g in per.values():
                if nid == 'total':
                    cells.append(f'<td>{mins(g["total"])}</td>')
                    continue
                n = next((x for x in g['nodes'] if x['id'] == nid), None)
                cells.append(f'<td>{mins(n["end"] - n["start"])}<small>{esc(n["detail"])}</small></td>' if n else '<td>\u2013</td>')
            rows.append(f'<tr><th scope="row">{esc(label)}</th>{"".join(cells)}</tr>')
        parts.append(f'<details class="ail-times"><summary>{esc(names[key])}: every step\u2019s time</summary>'
                     f'<div class="ail-tablewrap"><table><thead><tr><th scope="col">Step</th>{head}</tr></thead>'
                     f'<tbody>{"".join(rows)}</tbody></table></div></details>')
    return ''.join(parts)


def facts_html(eval_dir, rows, runs):
    machine = json.loads((eval_dir / 'machine.json').read_text())
    ollama = machine.get('ollama', '').replace('ollama version is ', '')
    total = len(rows) + sum(1 for r in runs.values() if r['status'] != 'skipped')
    return (f'<div><dt>Machine</dt><dd>{esc(machine["chip"])}, {machine["memory_gb"]} GB</dd></div>'
            f'<div><dt>Runs</dt><dd>{total} runs on December 26, 2026</dd></div>'
            f'<div><dt>Models</dt><dd>4, all on Ollama {esc(ollama)}</dd></div>'
            f'<div><dt>Cloud calls</dt><dd>None for the models</dd></div>')


def replace_block(text, name, content):
    pat = re.compile(rf'(<!-- ail:{name} -->).*?(<!-- /ail:{name} -->)', re.S)
    if not pat.search(text):
        raise SystemExit(f'No ail:{name} block in {PAGE}')
    return pat.sub(lambda m: m.group(1) + content + m.group(2), text)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--eval', required=True, type=pathlib.Path)
    ap.add_argument('--agents', required=True, type=pathlib.Path)
    ap.add_argument('--eval-commit', required=True)
    ap.add_argument('--agents-commit', required=True)
    a = ap.parse_args()

    rows = load_eval(a.eval)
    runs = load_runs(a.agents, a.eval, a.agents_commit, a.eval_commit)
    g = graphs(a.agents)

    (OUT / 'runs').mkdir(parents=True, exist_ok=True)
    for (agent, sub), r in runs.items():
        if r['status'] != 'skipped':
            (OUT / 'runs' / f'{agent}--{sub}.json').write_text(json.dumps(r, ensure_ascii=False, separators=(',', ':')))
    (OUT / 'graphs.json').write_text(json.dumps(g, ensure_ascii=False, separators=(',', ':')))

    text = PAGE.read_text()
    text = replace_block(text, 'facts', facts_html(a.eval, rows, runs))
    text = replace_block(text, 'board', board_html(rows))
    text = replace_block(text, 'bugs', bugs_html(rows))
    text = replace_block(text, 'runs', runs_html(runs))
    text = replace_block(text, 'times', graph_tables(g))
    text = replace_block(text, 'evalsrc', f'<a href="{esc(f"{REPO}/tree/{a.eval_commit}/lab-runs/{a.eval.name}/model-eval")}">Every raw answer on GitHub \u2192</a>')
    PAGE.write_text(text)
    done = sum(1 for r in runs.values() if r['status'] == 'done')
    print(f'{len(rows)} eval rows, {len(runs)} agent runs ({done} finished), graphs for {sum(len(v) for v in g.values())} swarm runs')


if __name__ == '__main__':
    main()
