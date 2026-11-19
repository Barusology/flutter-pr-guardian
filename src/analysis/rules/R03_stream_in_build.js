import { changedInRange, fileContext, makeFinding } from './shared.js';

function argumentValue(code, start, end) {
  let depth = 0;
  for (let index = start; index < end; index += 1) {
    const character = code[index];
    if (character === '(' || character === '[' || character === '{') depth += 1;
    else if (character === ')' || character === ']' || character === '}') {
      if (depth === 0) return code.slice(start, index);
      depth -= 1;
    } else if (character === ',' && depth === 0) {
      return code.slice(start, index);
    }
  }
  return code.slice(start, end);
}

export function analyze({ files = [] }) {
  const findings = [];

  for (const file of files) {
    if (!file.path?.endsWith('.dart') || file.isBinary) continue;
    const context = fileContext(file);

    for (const method of context.methods.filter(({ name }) => name === 'build')) {
      if (!changedInRange(file, method.startLine, method.endLine)) continue;
      const body = context.code.slice(method.bodyStart, method.bodyEnd);
      const builderPattern = /\b(?:StreamBuilder|FutureBuilder)\b(?:\s*<[^>]*>)?\s*\(/g;
      let builderMatch = builderPattern.exec(body);

      while (builderMatch) {
        const openIndex = method.bodyStart + builderMatch.index + builderMatch[0].lastIndexOf('(');
        const closeIndex = context.pairs.get(openIndex);
        if (closeIndex === undefined) {
          builderMatch = builderPattern.exec(body);
          continue;
        }

        const propertyPattern = /\b(stream|future)\s*:/g;
        const argumentsCode = context.code.slice(openIndex + 1, closeIndex);
        let propertyMatch = propertyPattern.exec(argumentsCode);
        while (propertyMatch) {
          const valueStart = openIndex + 1 + propertyMatch.index + propertyMatch[0].length;
          const value = argumentValue(context.code, valueStart, closeIndex).trim();
          if (/^(?:await\s+)?(?:[A-Za-z_$][\w$]*\s*\.\s*)*[A-Za-z_$][\w$]*\s*\(/.test(value)) {
            const line = context.lineAt(valueStart);
            findings.push(
              makeFinding(
                'R03',
                /\.snapshots\s*\(/.test(value) ? 'high' : 'medium',
                'high',
                file.path,
                line,
                `${propertyMatch[1]} created inside build()`,
                'The builder is reconstructed whenever build runs, which can repeatedly create asynchronous work and reset its state.',
                `Create and retain the ${propertyMatch[1]} outside \`build()\`, then pass the stored value to the builder.`,
              ),
            );
            break;
          }
          propertyMatch = propertyPattern.exec(argumentsCode);
        }

        builderPattern.lastIndex = builderMatch.index + builderMatch[0].length;
        builderMatch = builderPattern.exec(body);
      }
    }
  }

  return findings;
}
