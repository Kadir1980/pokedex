"""Reads Serebii's item and TM list pages (saved by fetch_serebii.py) into plain rows."""
import re
from html.parser import HTMLParser


class _Tables(HTMLParser):
    """Collects every table as rows of cells; each cell keeps a token list:
    ('a', text, href), ('i', text), ('b', text), ('t', text), ('br',)."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tables, self.stack = [], []  # stack of tables being read: [rows]
        self.cell, self.fmt, self.link = None, [], None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'table':
            self.stack.append([])
        elif tag == 'tr' and self.stack:
            self.stack[-1].append([])
        elif tag in ('td', 'th') and self.stack and self.stack[-1]:
            self.cell = []
            self.stack[-1][-1].append(self.cell)
        elif self.cell is not None:
            if tag == 'br':
                self.cell.append(('br',))
            elif tag in ('i', 'em', 'b', 'strong', 'u'):
                self.fmt.append({'em': 'i', 'strong': 'b'}.get(tag, tag))
                if self.link is not None and tag != 'i' and tag != 'em':
                    self.link[2] = True  # bold or underlined text inside the link
            elif tag == 'a':
                self.link = [a.get('href') or '', '', 'b' in self.fmt or 'u' in self.fmt]
            elif tag == 'img' and a.get('alt'):
                self.cell.append(('img', a['alt'], a.get('src') or ''))

    def handle_endtag(self, tag):
        if tag == 'table' and self.stack:
            self.tables.append(self.stack.pop())
            self.cell = None
        elif tag in ('td', 'th'):
            self.cell = None
        elif self.cell is not None:
            if tag in ('i', 'em', 'b', 'strong', 'u') and self.fmt:
                self.fmt.pop()
            elif tag == 'a' and self.link:
                href, text, strong = self.link
                self.link = None
                if text.strip():
                    self.cell.append(('a', text, href, strong))

    def handle_data(self, data):
        if self.cell is None:
            return
        if self.link is not None:
            self.link[1] += data
            return
        if not data.strip() and ',' not in data:
            if data and self.cell and self.cell[-1][0] == 't':
                self.cell[-1] = ('t', self.cell[-1][1] + ' ')
            return
        kind = 'i' if 'i' in self.fmt else 'b' if ('b' in self.fmt or 'u' in self.fmt) else 't'
        if self.cell and self.cell[-1][0] == kind and kind != 'a':
            self.cell[-1] = (kind, self.cell[-1][1] + data)
        else:
            self.cell.append((kind, data))


def tables(html):
    p = _Tables()
    p.feed(html)
    return p.tables


def text(cell):
    return re.sub(r'\s+', ' ', ''.join(t[1] for t in cell if t[0] in ('a', 'i', 'b', 't'))).strip()


def lines(cell):
    out, cur = [], []
    for t in cell:
        if t[0] == 'br':
            out.append(cur)
            cur = []
        else:
            cur.append(t)
    out.append(cur)
    return [l for l in out if text(l)]


def href(cell, part):
    for t in cell:
        if t[0] == 'a' and part in t[2]:
            return t[2]
    return None
