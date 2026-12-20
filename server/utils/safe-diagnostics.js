function sanitizeMessage(message) {
  return String(message || 'Unknown error')
    .replace(/https?:\/\/[^\s]+/gi, '[redacted-url]')
    .replace(/(?:mongodb(?:\+srv)?|postgres(?:ql)?):\/\/[^\s]+/gi, '[redacted-connection]')
    .replace(/(bearer|password|token|secret|key)\s*[:=]\s*[^\s]+/gi, '$1=[redacted]')
    .slice(0, 300);
}

function safeErrorDetails(error, operation, fallbackMessage) {
  return {
    operation,
    name: error?.name || 'Error',
    code: error?.code || 'UNKNOWN',
    status: error?.status || error?.statusCode || 'UNKNOWN',
    message: sanitizeMessage(error?.message || fallbackMessage)
  };
}

function createDiagnosticError(operation, error, message) {
  const diagnosticError = new Error(message, { cause: error });
  diagnosticError.diagnostic = safeErrorDetails(error, operation, message);
  return diagnosticError;
}

module.exports = { createDiagnosticError, safeErrorDetails };