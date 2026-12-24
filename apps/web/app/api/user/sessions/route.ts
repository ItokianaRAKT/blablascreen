import { readSession, savedRoutes } from "../../../../src/server/saved";
import { sessions } from "../../../../src/server/schema";

export const { GET, POST, DELETE, OPTIONS } = savedRoutes(sessions, readSession);
