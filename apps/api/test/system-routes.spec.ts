import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, NestFastifyApplication } from "@nestjs/platform-fastify";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { RoomsService } from "../src/modules/rooms/application/rooms.service";
import { SystemController } from "../src/modules/system/presentation/system.controller";
import { PrismaService } from "../src/shared/database/prisma.service";
import { RedisService } from "../src/shared/redis/redis.service";

const { appTemplate } = vi.hoisted(() => ({
  appTemplate: `<!doctype html>
<html>
  <head>
    <!-- SEO_HEAD_START -->
    <meta name="robots" content="noindex, nofollow" />
    <meta property="og:title" content="GatherWheel — shared room" />
    <title>GatherWheel — shared room</title>
    <!-- SEO_HEAD_END -->
  </head>
  <body><div id="root"></div></body>
</html>`,
}));

vi.mock("node:fs/promises", () => ({
  readFile: vi.fn(async () => appTemplate),
}));

@Module({
  controllers: [SystemController],
  providers: [
    { provide: PrismaService, useValue: {} },
    { provide: RedisService, useValue: {} },
    {
      provide: RoomsService,
      useValue: {
        linkPreview: async (code: string) => ({
          code,
          title: "Friday & Friends",
          requiresPassword: false,
          locale: "es",
        }),
      },
    },
  ],
})
class SystemRoutesTestModule {}

describe("system route registration", () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await NestFactory.create<NestFastifyApplication>(
      SystemRoutesTestModule,
      new FastifyAdapter({ routerOptions: { ignoreTrailingSlash: true } }),
      { logger: false },
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each([
    ["/en", "/"],
    ["/en/", "/"],
    ["/ru", "/ru/"],
    ["/uk", "/uk/"],
    ["/de", "/de/"],
    ["/zh", "/zh/"],
    ["/zh-hant", "/zh-hant/"],
    ["/es", "/es/"],
    ["/pt", "/pt/"],
    ["/ja", "/ja/"],
    ["/vi", "/vi/"],
    ["/ms", "/ms/"],
  ])("redirects %s to its canonical path", async (path, location) => {
    const response = await app
      .getHttpAdapter()
      .getInstance()
      .inject({ method: "GET", url: path });

    expect(response.statusCode).toBe(308);
    expect(response.headers.location).toBe(location);
  });

  it("lists every localized home page and Chinese script in the sitemap", async () => {
    const response = await app
      .getHttpAdapter()
      .getInstance()
      .inject({
        method: "GET",
        url: "/sitemap.xml",
        headers: { host: "gatherwheel.test" },
      });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('hreflang="zh-Hans"');
    expect(response.body).toContain('hreflang="zh-Hant"');
    expect(response.body).toContain("http://gatherwheel.test/zh-hant/");
    expect(response.body).toContain("http://gatherwheel.test/es/");
    expect(response.body).toContain("http://gatherwheel.test/pt/");
    expect(response.body).toContain("http://gatherwheel.test/ja/");
    expect(response.body).toContain('hreflang="vi"');
    expect(response.body).toContain('hreflang="ms"');
    expect(response.body).toContain("<loc>http://gatherwheel.test/vi/</loc>");
    expect(response.body).toContain("<loc>http://gatherwheel.test/ms/</loc>");
  });

  it("describes the product for AI assistants in llms.txt", async () => {
    const response = await app
      .getHttpAdapter()
      .getInstance()
      .inject({
        method: "GET",
        url: "/llms.txt",
        headers: { host: "gatherwheel.test" },
      });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/plain");
    expect(response.body).toContain("# GatherWheel");
    expect(response.body).toContain("up to 100 people");
    expect(response.body).toContain("(http://gatherwheel.test/es/)");
  });

  it.each(["vi", "ms"])("serves the prerendered %s home page", async (locale) => {
    const response = await app
      .getHttpAdapter()
      .getInstance()
      .inject({ method: "GET", url: `/${locale}/` });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(readFile).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp(`index\\.${locale}\\.html$`)),
      "utf8",
    );
  });

  it("keeps the noindex app head for Googlebot", async () => {
    const response = await app
      .getHttpAdapter()
      .getInstance()
      .inject({
        method: "GET",
        url: "/r/Ab7xK2pQ",
        headers: { host: "gatherwheel.test", "user-agent": "Googlebot/2.1" },
      });

    expect(response.statusCode).toBe(200);
    expect(response.headers.vary).toBe("User-Agent");
    expect(response.body).toContain(
      '<meta name="robots" content="noindex, nofollow" />',
    );
    expect(response.body).not.toContain('property="og:url"');
  });

  it("serves dynamic preview metadata only to a known preview bot", async () => {
    const response = await app
      .getHttpAdapter()
      .getInstance()
      .inject({
        method: "GET",
        url: "/r/Ab7xK2pQ?invite=true",
        headers: {
          host: "gatherwheel.test",
          "user-agent": "TelegramBot (like TwitterBot)",
        },
      });

    expect(response.statusCode).toBe(200);
    expect(response.headers.vary).toBe("User-Agent");
    expect(response.body).not.toContain('name="robots"');
    expect(response.body).toContain(
      '<meta property="og:title" content="Friday &amp; Friends | GatherWheel" />',
    );
    expect(response.body).toContain(
      '<meta property="og:url" content="http://gatherwheel.test/r/Ab7xK2pQ" />',
    );
    // The host created the room in Spanish, so guests get a Spanish description.
    expect(response.body).toContain('<meta property="og:locale" content="es_MX" />');
    expect(response.body).toContain("Entra a la sala y giren juntos la misma ruleta");
  });
});
