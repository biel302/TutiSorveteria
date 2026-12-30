import { sql } from "../src/lib/db.ts";
import { migrar } from "./migrar.ts";

await migrar(sql);
await sql.end();
