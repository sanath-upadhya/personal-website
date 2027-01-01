#!/usr/bin/env python3
"""Scrub-check for the agent control plane replay bundle.

The bundle at public/agent-control-plane/replay.json is exported by the
localhost console in the ai-agents repo, which already refuses to export
anything leak-shaped. This is the second, independent check on the
committed file, so a hand-edited or stale bundle cannot publish secrets,
paths or private details either. Run by hand with
    python3 design/check-replay.py
and in CI once the owner adds the workflow step (see README, "Agent
control plane page"). Exits non-zero and prints every finding.
"""
import json
import pathlib
import re
import sys

BUNDLE = (pathlib.Path(__file__).resolve().parent.parent
          / 'public' / 'agent-control-plane' / 'replay.json')

PATTERNS = [
    ('secret-shaped token', re.compile(
        r'(?i)(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}'
        r'|sk-[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}'
        r'|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)')),
    ('email address', re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')),
    ('IP address', re.compile(
        r'\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b')),
    ('authorization header', re.compile(r'(?i)\bBearer\s+[A-Za-z0-9._~+/=-]{8,}')),
    ('home-directory path', re.compile(r'(?:/Users/|/home/)[^/\s"\']+')),
    ('windows home path', re.compile(r'(?i)[A-Z]:\\Users\\[^\\\s"\']+')),
    ('absolute local path', re.compile(r'(?:/opt/|/var/|/tmp/|/private/|/etc/|/usr/local/)[^\s"\']*')),
]
FORBIDDEN_KEYS = {'command', 'workingDirectory', 'logPath', 'initiatedBy',
                  'decidedBy', 'secretEnv'}


def walk(node, path, problems):
    if isinstance(node, dict):
        for key, value in node.items():
            if key in FORBIDDEN_KEYS:
                problems.append(f'{path}.{key}: forbidden key in replay bundle')
            walk(value, f'{path}.{key}', problems)
    elif isinstance(node, list):
        for i, value in enumerate(node):
            walk(value, f'{path}[{i}]', problems)


def main():
    if not BUNDLE.exists():
        sys.exit(f'{BUNDLE} is missing')
    text = BUNDLE.read_text(encoding='utf-8')
    problems = []
    try:
        bundle = json.loads(text)
    except json.JSONDecodeError as e:
        sys.exit(f'replay bundle is not valid JSON: {e}')
    if bundle.get('kind') != 'agent-control-plane-replay':
        problems.append('kind is not agent-control-plane-replay')
    if bundle.get('schemaVersion') != 1:
        problems.append(f"unsupported schemaVersion {bundle.get('schemaVersion')!r}")
    if not isinstance(bundle.get('sample'), bool):
        problems.append('sample flag missing: demo data must be labelled')
    if not isinstance(bundle.get('run'), dict):
        problems.append('run tree missing')
    walk(bundle, '$', problems)
    for label, pattern in PATTERNS:
        found = pattern.search(text)
        if found:
            problems.append(f'{label}: {found.group(0)}')
    if problems:
        print('\n'.join(problems))
        sys.exit(1)
    kind = 'sample (demo data)' if bundle['sample'] else 'real run'
    print(f'Replay bundle OK: schema v1, {kind}, no leaks found.')


if __name__ == '__main__':
    main()
