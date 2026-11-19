const DEFAULT_LIMITS = {
  maxFiles: 50,
  maxLinesPerFile: 500,
  maxDiffBytes: 512 * 1024,
};

function stripGitPrefix(path) {
  if (!path || path === '/dev/null') return null;
  return path.replace(/^[ab]\//, '');
}

function parseGitPaths(line) {
  const match = line.match(/^diff --git a\/(.+) b\/(.+)$/);
  return match ? { oldPath: match[1], newPath: match[2] } : { oldPath: null, newPath: null };
}

function parseFileHeaderPath(line) {
  const value = line.slice(4).split('\t', 1)[0];
  return stripGitPrefix(value);
}

function addUnique(reasons, reason) {
  if (!reasons.includes(reason)) reasons.push(reason);
}

export function parseDiff(unifiedDiff, limits = {}) {
  if (typeof unifiedDiff !== 'string') {
    throw new TypeError('unifiedDiff must be a string');
  }

  const options = { ...DEFAULT_LIMITS, ...limits };
  const partialReasons = [];
  const encoded = new TextEncoder().encode(unifiedDiff);
  let text = unifiedDiff;

  if (encoded.length > options.maxDiffBytes) {
    addUnique(partialReasons, `Diff exceeds the ${options.maxDiffBytes}-byte analysis limit.`);
    text = new TextDecoder().decode(encoded.slice(0, options.maxDiffBytes));
  }

  const lines = text.split(/\r\n|\n|\r/);
  const files = [];
  let current = null;
  let hunk = null;
  let oldLine = 0;
  let newLine = 0;
  let skipCurrent = false;

  const startFile = (header) => {
    if (files.length >= options.maxFiles) {
      addUnique(partialReasons, `Diff exceeds the ${options.maxFiles}-file analysis limit.`);
      current = null;
      hunk = null;
      skipCurrent = true;
      return;
    }

    current = {
      path: header.newPath ?? header.oldPath,
      oldPath: header.oldPath,
      status: 'modified',
      isBinary: false,
      hunks: [],
      addedLines: [],
      deletedLines: [],
    };
    files.push(current);
    hunk = null;
    skipCurrent = false;
  };

  for (const line of lines) {
    if (line.startsWith('diff --git ')) {
      startFile(parseGitPaths(line));
      continue;
    }

    if (!current || skipCurrent) continue;

    if (line.startsWith('rename from ')) {
      current.oldPath = line.slice('rename from '.length);
      current.status = 'renamed';
      continue;
    }

    if (line.startsWith('rename to ')) {
      current.path = line.slice('rename to '.length);
      current.status = 'renamed';
      continue;
    }

    if (line.startsWith('new file mode ')) {
      current.status = 'added';
      continue;
    }

    if (line.startsWith('deleted file mode ')) {
      current.status = 'deleted';
      continue;
    }

    if (line.startsWith('Binary files ') || line.startsWith('GIT binary patch')) {
      current.isBinary = true;
      hunk = null;
      continue;
    }

    if (line.startsWith('--- ')) {
      current.oldPath = parseFileHeaderPath(line);
      continue;
    }

    if (line.startsWith('+++ ')) {
      const newPath = parseFileHeaderPath(line);
      if (newPath) current.path = newPath;
      else current.status = 'deleted';
      if (!current.oldPath) current.status = 'added';
      continue;
    }

    const hunkHeader = line.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/);
    if (hunkHeader) {
      oldLine = Number(hunkHeader[1]);
      newLine = Number(hunkHeader[3]);
      hunk = {
        oldStart: oldLine,
        oldCount: Number(hunkHeader[2] ?? 1),
        newStart: newLine,
        newCount: Number(hunkHeader[4] ?? 1),
        addedLines: [],
        deletedLines: [],
      };
      current.hunks.push(hunk);
      continue;
    }

    if (!hunk || line.startsWith('\\ No newline at end of file')) continue;

    if (line.startsWith('+')) {
      const added = { line: newLine, text: line.slice(1) };
      if (current.addedLines.length < options.maxLinesPerFile) {
        current.addedLines.push(added);
        hunk.addedLines.push(added);
      } else {
        addUnique(
          partialReasons,
          `${current.path ?? 'A file'} exceeds the ${options.maxLinesPerFile}-added-line analysis limit.`,
        );
      }
      newLine += 1;
      continue;
    }

    if (line.startsWith('-')) {
      const deleted = { line: oldLine, text: line.slice(1) };
      current.deletedLines.push(deleted);
      hunk.deletedLines.push(deleted);
      oldLine += 1;
      continue;
    }

    if (line.startsWith(' ')) {
      oldLine += 1;
      newLine += 1;
    }
  }

  return { files, partial: partialReasons.length > 0, partialReasons };
}
