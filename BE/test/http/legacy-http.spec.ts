import { Body, Controller, Get, type INestApplication, Module, type MiddlewareConsumer, Post, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { HttpExceptionFilter } from "@/shared/presentation/filters/http-exception.filter";
import { RequestIdMiddleware } from "@/shared/presentation/middleware/request-id.middleware";
import { EmptyRequestPipe } from "@/shared/presentation/pipes/empty-request.pipe";

// 역할 : 기존 bootstrap의 빈 요청과 프로필 조회를 업무 저장소 없이 재현합니다.
@Controller("legacy")
class LegacyController {
  // API : 기존 POST의 기본 상태와 빈 객체 허용을 고정합니다.
  @Post()
  submit(@Body(EmptyRequestPipe) _body: unknown) {
    void _body;
    return { success: true };
  }

  // API : 기존 조회의 별도 자격 검사 전송 모양을 확인합니다.
  @Get()
  read() {
    return { profile: null };
  }
}

// 역할 : 기존 AppModule과 동일한 등록 순서를 유지합니다.
@Module({ controllers: [LegacyController] })
class LegacyModule {
  // 기능 : 기본 파서 다음에 기존 middleware를 등록합니다.
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes("*");
  }
}

describe("기존 HTTP 호환 경로", () => {
  let app: INestApplication;
  let url: string;
  const origin = "https://admin.example.test";

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [LegacyModule] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    app.useGlobalFilters(new HttpExceptionFilter());
    app.enableCors({ origin: [origin], credentials: true });
    await app.listen(0, "127.0.0.1");
    url = (await app.getUrl()) + "/legacy";
  });
  afterAll(async () => app.close());

  it("Admin GET은 JSON 헤더와 기존 추적값을 허용한다", async () => {
    const response = await fetch(url, { headers: { origin, "content-type": "application/json", "x-request-id": "legacy" } });
    expect(response.headers.get("x-request-id")).toBe("legacy");
    expect(response.headers.get("access-control-allow-credentials")).toBe("true");
    expect(await response.json()).toEqual({ profile: null });
  });

  it.each([["{}", 201], ['{"extra":false}', 400]] as const)("기존 POST %s", async (body, status) => {
    const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body });
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(status === 201 ? { success: true } :
      { statusCode: 400, error: { statusCode: 400, message: "Request must be an empty object", error: "Bad Request" } });
  });
});
