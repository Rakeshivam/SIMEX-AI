import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type {
  AssetDownloadUrlResponse,
  CursorPage,
  ExperienceAnimationView,
  ExperienceAssetVariantView,
  ExperienceComponentView,
  ExperienceDetailResponse,
  ExperienceLayerView,
  ExperienceSummaryView,
  LanguageCode,
  QualityTier,
} from "@simex/types";
import { type ListExperiencesQuery, uuidSchema } from "@simex/validation";
import { PrismaService } from "../../infrastructure/prisma.service";
import { i18nMatches, pickI18n } from "../catalog/catalog.mapper";
import { CatalogService } from "../catalog/catalog.service";

function pickPreferredVariant(
  variants: ExperienceAssetVariantView[],
  requestedTier: QualityTier
): ExperienceAssetVariantView | null {
  if (variants.length === 0) return null;
  return (
    variants.find((v) => v.qualityTier === requestedTier) ??
    variants.find((v) => v.qualityTier === "LOW") ??
    variants[0] ??
    null
  );
}

@Injectable()
export class ExperiencesService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CatalogService) private readonly catalogService: CatalogService,
    @Inject(ConfigService) private readonly configService: ConfigService
  ) {}

  private mapAssetVariants(
    assets: Array<{
      assetVersion: {
        id: string;
        assetId: string;
        qualityTier: QualityTier;
        cdnUrl: string;
        compression: "NONE" | "DRACO" | "KTX2" | "DRACO_KTX2";
        triangleCount: number;
        byteSize: number;
        sha256: string;
      };
    }>
  ): ExperienceAssetVariantView[] {
    return assets.map((ea) => ({
      assetVersionId: ea.assetVersion.id,
      assetId: ea.assetVersion.assetId,
      qualityTier: ea.assetVersion.qualityTier,
      cdnUrl: ea.assetVersion.cdnUrl,
      compression: ea.assetVersion.compression,
      triangleCount: ea.assetVersion.triangleCount,
      byteSize: ea.assetVersion.byteSize,
      sha256: ea.assetVersion.sha256,
    }));
  }

  async listExperiences(
    query: ListExperiencesQuery,
    userId?: string,
    contextIdHeader?: string
  ): Promise<CursorPage<ExperienceSummaryView>> {
    const scope = await this.catalogService.resolveScope(
      userId,
      query.lang,
      query.contextType,
      contextIdHeader
    );

    const rows = await this.prisma.experience.findMany({
      where: {
        status: "PUBLISHED",
        ...(query.subject ? { primarySubject: query.subject } : {}),
        ...(scope.contextType ? { recommendedContexts: { has: scope.contextType } } : {}),
        ...(query.supportsAr !== undefined ? { supportsMarkerlessAr: query.supportsAr } : {}),
      },
      orderBy: { slug: "asc" },
      include: {
        assets: {
          where: { role: "PRIMARY_MODEL" },
          include: { assetVersion: true },
        },
      },
    });

    const needle = query.q?.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (!needle) return true;
      return (
        row.slug.toLowerCase().includes(needle) ||
        i18nMatches(row.titleI18n, needle) ||
        i18nMatches(row.descriptionI18n, needle) ||
        row.primarySubject.toLowerCase().includes(needle)
      );
    });

    const startIdx = query.cursor ? Math.max(0, filtered.findIndex((e) => e.id === query.cursor) + 1) : 0;
    const slice = filtered.slice(startIdx, startIdx + query.limit);
    const hasMore = startIdx + slice.length < filtered.length;
    const nextCursor = hasMore ? (slice[slice.length - 1]?.id ?? null) : null;

    return {
      items: slice.map((row) => {
        const variants = this.mapAssetVariants(row.assets);
        return {
          id: row.id,
          slug: row.slug,
          title: pickI18n(row.titleI18n, scope.language),
          description: pickI18n(row.descriptionI18n, scope.language),
          primarySubject: row.primarySubject,
          recommendedContexts: row.recommendedContexts,
          supportsWeb3d: row.supportsWeb3d,
          supportsMobile3d: row.supportsMobile3d,
          supportsMarkerlessAr: row.supportsMarkerlessAr,
          currentVersion: row.currentVersion,
          defaultTierAsset: pickPreferredVariant(variants, query.qualityTier),
        };
      }),
      nextCursor,
      hasMore,
    };
  }

  async getExperienceDetail(
    idOrSlug: string,
    opts: { qualityTier?: QualityTier; lang?: LanguageCode; userId?: string; contextIdHeader?: string } = {}
  ): Promise<ExperienceDetailResponse> {
    const scope = await this.catalogService.resolveScope(opts.userId, opts.lang, undefined, opts.contextIdHeader);
    const isUuid = uuidSchema.safeParse(idOrSlug).success;

    const exp = await this.prisma.experience.findFirst({
      where: {
        status: "PUBLISHED",
        ...(isUuid ? { id: idOrSlug } : { slug: idOrSlug }),
      },
      include: {
        assets: {
          where: { role: "PRIMARY_MODEL" },
          include: { assetVersion: true },
        },
      },
    });

    if (!exp) {
      throw new NotFoundException({
        code: "EXPERIENCE_NOT_FOUND",
        message: "Published 3D/AR experience not found.",
      });
    }

    const variants = this.mapAssetVariants(exp.assets);
    const requestedTier = opts.qualityTier ?? "MEDIUM";

    const rawLayers = Array.isArray(exp.layersJson) ? exp.layersJson : [];
    const layers: ExperienceLayerView[] = rawLayers.map((raw) => {
      const l = raw as Record<string, unknown>;
      return {
        layerId: String(l.layerId ?? ""),
        label: pickI18n(l.labelI18n, scope.language),
        nodeNames: Array.isArray(l.nodeNames) ? l.nodeNames.map(String) : [],
        defaultVisible: l.defaultVisible !== false,
      };
    });

    const rawAnimations = Array.isArray(exp.animationsJson) ? exp.animationsJson : [];
    const animations: ExperienceAnimationView[] = rawAnimations.map((raw) => {
      const a = raw as Record<string, unknown>;
      return {
        clipId: String(a.clipId ?? ""),
        label: pickI18n(a.labelI18n, scope.language),
        durationSec: typeof a.durationSec === "number" ? a.durationSec : 4,
        defaultLoop: a.defaultLoop !== false,
      };
    });

    const rawComponents = Array.isArray(exp.componentAnnotationsI18n) ? exp.componentAnnotationsI18n : [];
    const components: ExperienceComponentView[] = rawComponents.map((raw) => {
      const c = raw as Record<string, unknown>;
      return {
        componentId: String(c.componentId ?? ""),
        meshName: String(c.meshName ?? ""),
        layerId: String(c.layerId ?? ""),
        title: pickI18n(c.titleI18n, scope.language),
        summary: pickI18n(c.summaryI18n, scope.language),
        cameraTarget: (Array.isArray(c.cameraTarget) && c.cameraTarget.length === 3
          ? c.cameraTarget
          : [0, 0, 0]) as [number, number, number],
        pinOffset: (Array.isArray(c.pinOffset) && c.pinOffset.length === 3
          ? c.pinOffset
          : [0, 0.2, 0]) as [number, number, number],
      };
    });

    const cam = (exp.defaultCameraPreset ?? {}) as Record<string, unknown>;

    return {
      id: exp.id,
      slug: exp.slug,
      title: pickI18n(exp.titleI18n, scope.language),
      description: pickI18n(exp.descriptionI18n, scope.language),
      primarySubject: exp.primarySubject,
      recommendedContexts: exp.recommendedContexts,
      supportsWeb3d: exp.supportsWeb3d,
      supportsMobile3d: exp.supportsMobile3d,
      supportsMarkerlessAr: exp.supportsMarkerlessAr,
      currentVersion: exp.currentVersion,
      defaultTierAsset: pickPreferredVariant(variants, requestedTier),
      defaultCameraPreset: {
        position: (Array.isArray(cam.position) && cam.position.length === 3
          ? cam.position
          : [0.5, 0.35, 0.75]) as [number, number, number],
        target: (Array.isArray(cam.target) && cam.target.length === 3
          ? cam.target
          : [0, 0, 0]) as [number, number, number],
        fovDeg: typeof cam.fovDeg === "number" ? cam.fovDeg : 45,
      },
      arPlacementConfig: (exp.arPlacementConfig ?? null) as ExperienceDetailResponse["arPlacementConfig"],
      layers,
      animations,
      components,
      assetVariants: variants,
    };
  }

  async getAssetDownloadUrl(assetId: string, qualityTier: QualityTier): Promise<AssetDownloadUrlResponse> {
    const versions = await this.prisma.assetVersion.findMany({
      where: { assetId, isLatest: true },
    });

    if (versions.length === 0) {
      throw new NotFoundException({
        code: "ASSET_NOT_FOUND",
        message: "Requested asset or latest version not found.",
      });
    }

    const chosen =
      versions.find((v) => v.qualityTier === qualityTier) ??
      versions.find((v) => v.qualityTier === "MEDIUM") ??
      versions[0]!;

    const cdnBase = this.configService.get<string>("CDN_PUBLIC_BASE_URL");
    const resolvedUrl = cdnBase
      ? `${cdnBase.replace(/\/+$/, "")}/${chosen.storageKey.replace(/^\/+/, "")}`
      : chosen.cdnUrl;

    return {
      assetId: chosen.assetId,
      assetVersionId: chosen.id,
      qualityTier: chosen.qualityTier,
      url: resolvedUrl,
      sha256: chosen.sha256,
      byteSize: chosen.byteSize,
      compression: chosen.compression,
      expiresInSeconds: 3600,
    };
  }
}
