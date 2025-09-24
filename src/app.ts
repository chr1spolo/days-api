import express, { Application } from "express";
import availableWorkingDayRoutes from "./routes/availableWorkingDayRoutes";

const app: Application = express();

app.use("/api", availableWorkingDayRoutes);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

export { app };
