import re

path = 'frontend/src/pages/Dashboard.jsx'
with open(path, encoding='utf-8') as f:
    text = f.read()

pattern = re.compile(r'<(/?)([A-Za-z0-9_]+)([^>]*)>')
stack = []
for m in pattern.finditer(text):
    tag = m.group(2)
    closing = m.group(1) == '/'
    rest = m.group(3)
    if tag.lower() in ['input', 'img', 'br', 'hr', 'meta', 'link'] or rest.strip().endswith('/'):
        continue
    if not closing:
        stack.append((tag, text.count('\n', 0, m.start()) + 1))
    else:
        line = text.count('\n', 0, m.start()) + 1
        if not stack:
            print('extra close', tag, 'at', line)
            break
        ot, ol = stack[-1]
        if ot.lower() != tag.lower():
            print('mismatch', ot, 'vs', tag, 'at', line, 'opening at', ol)
            break
        stack.pop()
else:
    print('done, remaining stack count', len(stack))
    if stack:
        print('remaining stack top 10', stack[-10:])
