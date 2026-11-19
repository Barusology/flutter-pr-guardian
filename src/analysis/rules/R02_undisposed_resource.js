import { changedInRange, fileContext, makeFinding } from './shared.js';

const RESOURCE_TYPES = [
  'AnimationController',
  'TextEditingController',
  'ScrollController',
  'PageController',
  'FocusNode',
  'StreamSubscription',
  'StreamController',
  'Timer',
];

function fieldName(line) {
  const match = line.match(/\b([A-Za-z_$][\w$]*)\s*(?:=[^;]*)?;\s*$/);
  return match?.[1] ?? null;
}

function directClassFields(context, classInfo) {
  const fields = [];
  const body = context.code.slice(classInfo.bodyStart, classInfo.bodyEnd);
  const parts = body.split(/(\r\n|\r|\n)/);
  let lineOffset = classInfo.bodyStart;
  let depth = 0;

  for (let index = 0; index < parts.length; index += 2) {
    const line = parts[index];
    const lineStart = lineOffset;
    lineOffset += line.length + (parts[index + 1]?.length ?? 0);

    const name = fieldName(line);
    if (depth === 0 && name && RESOURCE_TYPES.some((type) => new RegExp(`\\b${type}\\b`).test(line))) {
      fields.push({ name, line: context.lineAt(lineStart), declaration: line });
    }

    for (const character of line) {
      if (character === '{') depth += 1;
      else if (character === '}') depth -= 1;
    }
  }

  return fields;
}

export function analyze({ files = [] }) {
  const findings = [];

  for (const file of files) {
    if (!file.path?.endsWith('.dart') || file.isBinary) continue;
    const context = fileContext(file);

    for (const classInfo of context.classes) {
      if (!/\bextends\s+(?:[\w.]+\s+)?State\s*</.test(classInfo.header)) continue;
      const fields = directClassFields(context, classInfo);
      const dispose = context.methods.find(
        (method) => method.className === classInfo.name && method.name === 'dispose',
      );
      const disposeCode = dispose ? context.code.slice(dispose.bodyStart, dispose.bodyEnd) : '';

      for (const field of fields) {
        if (!changedInRange(file, field.line, field.line)) continue;
        const fieldPattern = new RegExp(
          `\\b${field.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:\\?\\.|\\.)?\\s*(?:dispose|cancel|close)\\s*\\(`,
        );
        if (fieldPattern.test(disposeCode)) continue;

        findings.push(
          makeFinding(
            'R02',
            'high',
            /\bwidget\s*\./.test(field.declaration) ? 'medium' : 'high',
            file.path,
            field.line,
            `Undisposed ${field.name}`,
            'This State-owned resource can retain listeners, timers, or other objects after the widget is removed.',
            `Call the resource's matching \`.dispose()\`, \`.cancel()\`, or \`.close()\` method from \`dispose()\` before calling \`super.dispose()\`.`,
          ),
        );
      }
    }
  }

  return findings;
}
