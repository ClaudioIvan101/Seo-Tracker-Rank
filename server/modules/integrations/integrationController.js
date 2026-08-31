import { sendApiSuccess } from "../../utils/apiResponse.js";
import { getIntegrationStatus } from "../../services/integrationStatusService.js";

export const getStatus = (req, res) => sendApiSuccess(req, res, {
    integrations: getIntegrationStatus(),
});
