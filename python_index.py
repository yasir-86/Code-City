"""Parse source text and attribute local diagnostics without executing it."""
import ast
import re
import warnings


def parse_source(source, name, lines, issue):
    tree = None
    failed = False
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter('always', SyntaxWarning)
        try:
            # Compilation checks context errors such as return outside a function.
            compile(source, name, 'exec', dont_inherit=True)
            for w in list(caught):
                if issubclass(w.category, SyntaxWarning):
                    issue(w.lineno, str(w.message), origin='Python parser')
            tree = ast.parse(source, filename=name)
        except (SyntaxError, ValueError) as exc:
            failed = True
            n = getattr(exc, 'lineno', None) or 1
            issue(n, getattr(exc, 'msg', str(exc)), 'error', 'Python parser')
            # Only trust a single-line repair inside an intact, indented suite.
            # Do not guess scope from def-like text in comments or strings.
            if (type(exc) is SyntaxError and 1 <= n <= len(lines)
                    and exc.end_lineno in (None, n) and exc.msg == 'invalid syntax'):
                indent = re.match(r'[ \t]+', lines[n-1])
                if indent and not re.match(r'\s*(?:async\s+)?(?:class|def)\b', lines[n-1]):
                    fixed = lines.copy()
                    fixed[n-1] = indent[0] + 'pass'
                    try:
                        tree = ast.parse('\n'.join(fixed), filename=name)
                    except (SyntaxError, ValueError):
                        pass

    return tree, failed


def inspect_file(source, name, previews=True):
    lines = source.splitlines()
    rooms, issues, classes = [], [], []

    def issue(line, text, level='warning', origin='Local checks'):
        issues.append(dict(line=line or 1, text=text, level=level, source=origin))

    def room(label, start, end):
        return dict(name=label, line=start, end=end, issues=[],
                    preview=[s[:240] for s in lines[start-1:min(end, start+31)]] if previews else [])

    tree, failed = parse_source(source, name, lines, issue)

    def visit(node, prefix=''):
        if isinstance(node, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
            prefix += node.name
            if isinstance(node, ast.ClassDef):
                classes.append(dict(name=prefix, line=node.lineno))
                # Methods already have floors. Give a data-only class its own
                # address too, without shifting existing method floor numbers.
                if not any(isinstance(child, (ast.FunctionDef, ast.AsyncFunctionDef)) for child in node.body):
                    floor = room(prefix, node.lineno, node.end_lineno or node.lineno)
                    floor['kind'] = 'class'
                    rooms.append(floor)
            else:
                r = room(prefix, node.lineno, node.end_lineno or node.lineno)
                r['async'] = isinstance(node, ast.AsyncFunctionDef)
                rooms.append(r)
                for d in node.args.defaults + node.args.kw_defaults:
                    if isinstance(d, (ast.List, ast.Dict, ast.Set)):
                        issue(d.lineno, 'Mutable default value persists between calls.')
            prefix += '.'
        if isinstance(node, ast.ExceptHandler) and node.type is None:
            issue(node.lineno, 'Bare except catches interrupts as well as errors.')
        for child in ast.iter_child_nodes(node):
            visit(child, prefix)

    if tree:
        visit(tree)
    rooms.sort(key=lambda r: r['line'])
    module = room('Module / top level', 1, max(1, len(lines)))
    for d in issues:
        candidates = (r for r in rooms if r['line'] <= d['line'] <= r['end'])
        target = min(candidates, key=lambda r: r['end']-r['line'], default=module)
        target['issues'].append(d)
        if failed and d['level'] == 'error' and target is module:
            d['building'] = True
    for r in [module, *rooms]:
        r['level'] = level(r['issues'])
        if previews and r['issues'] and r['issues'][0]['line'] >= r['line'] + len(r['preview']):
            first = max(r['line'], r['issues'][0]['line']-6)
            r['preview_line'] = first
            r['preview'] = [x[:240] for x in lines[first-1:min(r['end'], first+31)]]
    return dict(path=name, district=name.rpartition('/')[0] or '(root)', classes=classes,
                lines=len(lines), rooms=[module, *rooms], issues=issues, level=level(issues))


def level(issues):
    return ('error' if any(d['level']=='error' for d in issues) else
            'warning' if any(d['level']=='warning' for d in issues) else 'info' if issues else 'ok')
