const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const configuredLevel = (process.env.LOG_LEVEL || "debug").toLowerCase();
const activeLevel = LOG_LEVELS[configuredLevel] ?? LOG_LEVELS.debug;

function formatContext(context) {
  if (!context) {
    return "";
  }

  try {
    return ` ${JSON.stringify(context)}`;
  } catch {
    return " [unserializable-context]";
  }
}

function write(level, message, context) {
  if ((LOG_LEVELS[level] ?? -1) > activeLevel) {
    return;
  }

  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] [${level.toUpperCase()}] ${message}${formatContext(context)}`;

  if (level === "error") {
    console.error(line);
    return;
  }

  if (level === "warn") {
    console.warn(line);
    return;
  }

  console.log(line);
}

export const logger = {
  error(message, context) {
    write("error", message, context);
  },
  warn(message, context) {
    write("warn", message, context);
  },
  info(message, context) {
    write("info", message, context);
  },
  debug(message, context) {
    write("debug", message, context);
  },
};
