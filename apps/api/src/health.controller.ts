import { Controller, Get } from "@nestjs/common";

@Controller("health")
export class HealthController {
  @Get()
  check() {
    return { status: "ok", service: "paysplit-api", mode: "demo", timestamp: new Date().toISOString() };
  }
}
