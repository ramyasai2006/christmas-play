function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    response.status(400).json({ error: "Request body must be valid JSON." });
    return;
  }

  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  if (statusCode >= 500) {
    console.error("API request failed:", error);
  }

  response.status(statusCode).json({
    error: statusCode >= 500 ? "An unexpected server error occurred." : error.message,
  });
}

module.exports = errorHandler;
