import { Router, type IRouter } from "express";
import healthRouter from "./health";
import remicRouter from "./remic";

const router: IRouter = Router();

router.use(healthRouter);
router.use(remicRouter);

export default router;
