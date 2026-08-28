export const sendApiError = (req, res, {
    status = 500,
    code = "INTERNAL_ERROR",
    message = "Ocurrió un error inesperado. Intentá nuevamente.",
    details,
} = {}) => res.status(status).json({
    success: false,
    message,
    error: { code, ...(details && Object.keys(details).length > 0 && { details }) },
    requestId: req.requestId,
});

export const sendApiSuccess = (req, res, body = {}, status = 200) => res.status(status).json({
    success: true,
    ...body,
    requestId: req.requestId,
});
