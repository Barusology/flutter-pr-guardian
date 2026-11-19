const CONTROL_NAMES = new Set(['if', 'for', 'while', 'switch', 'catch', 'assert', 'when']);

function blankRange(characters, start, end) {
  for (let index = start; index < end; index += 1) {
    if (characters[index] !== '\n' && characters[index] !== '\r') characters[index] = ' ';
  }
}

function maskCommentsAndStrings(source) {
  const characters = [...source];
  let index = 0;

  while (index < source.length) {
    if (source.startsWith('//', index)) {
      let end = index + 2;
      while (end < source.length && source[end] !== '\n' && source[end] !== '\r') end += 1;
      blankRange(characters, index, end);
      index = end;
      continue;
    }

    if (source.startsWith('/*', index)) {
      let end = index + 2;
      let depth = 1;
      while (end < source.length && depth > 0) {
        if (source.startsWith('/*', end)) {
          depth += 1;
          end += 2;
        } else if (source.startsWith('*/', end)) {
          depth -= 1;
          end += 2;
        } else {
          end += 1;
        }
      }
      blankRange(characters, index, end);
      index = end;
      continue;
    }

    let quoteIndex = index;
    if ((source[index] === 'r' || source[index] === 'R') && /['"]/.test(source[index + 1] ?? '')) {
      quoteIndex += 1;
    }

    const quote = source[quoteIndex];
    if (quote === "'" || quote === '"') {
      const triple = source.startsWith(quote.repeat(3), quoteIndex);
      const delimiter = triple ? quote.repeat(3) : quote;
      let end = quoteIndex + delimiter.length;
      while (end < source.length) {
        if (!triple && source[end] === '\\') {
          end += 2;
          continue;
        }
        if (source.startsWith(delimiter, end)) {
          end += delimiter.length;
          break;
        }
        end += 1;
      }
      blankRange(characters, index, end);
      index = end;
      continue;
    }

    index += 1;
  }

  return characters.join('');
}

function buildDelimiterPairs(code) {
  const pairs = new Map();
  const stack = [];
  const opening = new Set(['{', '(', '[']);
  const closing = new Map([['}', '{'], [')', '('], [']', '[']]);

  for (let index = 0; index < code.length; index += 1) {
    const character = code[index];
    if (opening.has(character)) {
      stack.push({ character, index });
    } else if (closing.has(character)) {
      const last = stack.at(-1);
      if (last?.character === closing.get(character)) {
        stack.pop();
        pairs.set(last.index, index);
        pairs.set(index, last.index);
      }
    }
  }

  return pairs;
}

function lineAt(source, offset) {
  let line = 1;
  for (let index = 0; index < offset; index += 1) {
    if (source[index] === '\n') line += 1;
  }
  return line;
}

export function dartContext(source) {
  if (typeof source !== 'string') {
    throw new TypeError('Dart source must be a string');
  }

  const code = maskCommentsAndStrings(source);
  const pairs = buildDelimiterPairs(code);
  const classes = [];
  const classPattern = /\bclass\s+([A-Za-z_$][\w$]*)\b([^{}]*)\{/g;

  for (const match of code.matchAll(classPattern)) {
    const openIndex = match.index + match[0].lastIndexOf('{');
    const closeIndex = pairs.get(openIndex);
    if (closeIndex === undefined) continue;
    classes.push({
      name: match[1],
      header: match[0].slice(0, match[0].lastIndexOf('{')),
      start: match.index,
      bodyStart: openIndex + 1,
      bodyEnd: closeIndex,
      end: closeIndex + 1,
      startLine: lineAt(source, match.index),
      endLine: lineAt(source, closeIndex),
    });
  }

  const methods = [];
  for (let openIndex = 0; openIndex < code.length; openIndex += 1) {
    if (code[openIndex] !== '{') continue;
    const closeIndex = pairs.get(openIndex);
    if (closeIndex === undefined) continue;

    let headerStart = openIndex - 1;
    while (headerStart >= 0 && !';{}='.includes(code[headerStart])) headerStart -= 1;
    const header = code.slice(headerStart + 1, openIndex);
    const match = header.match(/\b([A-Za-z_$][\w$]*)\s*\([^;{}]*\)\s*(?:(?:async|sync)\s*\*?)?\s*$/s);
    if (!match || CONTROL_NAMES.has(match[1])) continue;

    const containingClass = classes.find(
      (candidate) => openIndex > candidate.bodyStart && openIndex < candidate.bodyEnd,
    );
    methods.push({
      name: match[1],
      header,
      start: headerStart + 1,
      bodyStart: openIndex + 1,
      bodyEnd: closeIndex,
      end: closeIndex + 1,
      startLine: lineAt(source, headerStart + 1),
      endLine: lineAt(source, closeIndex),
      async: /\basync\b/.test(header),
      className: containingClass?.name ?? null,
    });
  }

  return {
    source,
    code,
    pairs,
    classes,
    methods,
    lineAt: (offset) => lineAt(source, offset),
  };
}
