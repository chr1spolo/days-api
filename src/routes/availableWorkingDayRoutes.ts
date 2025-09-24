import { Router } from "express";
import { getNextWorkingDate } from "../controllers/workingDays.controller";

const router: Router = Router();

router.get("/working-date", getNextWorkingDate);

export default router;
