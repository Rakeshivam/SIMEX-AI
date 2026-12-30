"use client";

import type { SimexApiClient } from "@simex/api-client";
import { SimexApiError } from "@simex/api-client";
import type {
  CourseDetailResponse,
  CourseSummary,
  HomeRecommendationsResponse,
  LanguageCode,
  LearningContextType,
  LearningModality,
  SubjectSummary,
  UserProfileSummary,
} from "@simex/types";
import { SIMEX_COLORS_LIGHT, SIMEX_SPRINT3_COPY } from "@simex/ui";
import { useCallback, useEffect, useState } from "react";

interface CatalogDiscoverySectionProps {
  client: SimexApiClient;
  language: LanguageCode;
  profile: UserProfileSummary | null;
}

const MODALITY_FILTERS: Array<{ label: string; value: LearningModality | "ALL" }> = [
  { label: "All Formats", value: "ALL" },
  { label: "3D Models", value: "THREE_D" },
  { label: "Markerless AR", value: "MARKERLESS_AR" },
  { label: "Virtual Labs", value: "SIMULATION" },
];

export function CatalogDiscoverySection({
  client,
  language,
  profile,
}: CatalogDiscoverySectionProps) {
  const copy = SIMEX_SPRINT3_COPY[language];
  const activeContextType: LearningContextType = profile?.activeContext?.contextType ?? "SCHOOL";

  const [homeFeed, setHomeFeed] = useState<HomeRecommendationsResponse | null>(null);
  const [subjects, setSubjects] = useState<SubjectSummary[]>([]);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [selectedSubjectSlug, setSelectedSubjectSlug] = useState<string>("ALL");
  const [selectedModality, setSelectedModality] = useState<LearningModality | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourseDetail, setSelectedCourseDetail] = useState<CourseDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadCatalogAndHome = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const subjectPromise = client.getSubjects({ contextType: activeContextType, lang: language });
      const coursePromise = client.getCourses({
        contextType: activeContextType,
        ...(selectedSubjectSlug !== "ALL" ? { subjectSlug: selectedSubjectSlug } : {}),
        ...(selectedModality !== "ALL" ? { modality: selectedModality } : {}),
        ...(searchQuery.trim().length > 0 ? { q: searchQuery.trim() } : {}),
        lang: language,
        limit: 12,
      });

      const [loadedSubjects, loadedCourses, loadedHome] = await Promise.all([
        subjectPromise,
        coursePromise,
        profile ? client.getHomeRecommendations(language).catch(() => null) : Promise.resolve(null),
      ]);

      setSubjects(loadedSubjects);
      setCourses(loadedCourses.items);
      setHomeFeed(loadedHome);
    } catch (err) {
      if (err instanceof SimexApiError) {
        setErrorMsg(`${err.code}: ${err.message}`);
      } else {
        setErrorMsg("Catalog could not be loaded. Check if apps/api and DB seed ran.");
      }
    } finally {
      setLoading(false);
    }
  }, [client, activeContextType, language, selectedSubjectSlug, selectedModality, searchQuery, profile]);

  useEffect(() => {
    void loadCatalogAndHome();
  }, [loadCatalogAndHome]);

  async function handleInspectCourse(slug: string) {
    setErrorMsg(null);
    try {
      const detail = await client.getCourseDetail(slug, language);
      setSelectedCourseDetail(detail);
    } catch (err) {
      setErrorMsg(err instanceof SimexApiError ? err.message : "Failed to load course details.");
    }
  }

  async function handleEnroll(courseId: string) {
    if (!profile) {
      setErrorMsg("Please sign in or create an account above before enrolling in a course.");
      return;
    }
    setErrorMsg(null);
    setActionMsg(null);
    try {
      const res = await client.enrollInCourse(courseId);
      setActionMsg(res.alreadyEnrolled ? "Course already in your library." : "Enrolled successfully!");
      await loadCatalogAndHome();
      if (selectedCourseDetail?.id === courseId) {
        const refreshed = await client.getCourseDetail(selectedCourseDetail.slug, language);
        setSelectedCourseDetail(refreshed);
      }
    } catch (err) {
      setErrorMsg(err instanceof SimexApiError ? err.message : "Enrollment failed.");
    }
  }

  return (
    <section
      style={{
        marginTop: 28,
        backgroundColor: SIMEX_COLORS_LIGHT.bgSurface,
        border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
        borderRadius: 16,
        padding: 24,
        display: "grid",
        gap: 20,
      }}
    >
      {/* Context-Adaptive Home Greeting + Daily Goal + Continue Learning */}
      {profile && homeFeed && (
        <div
          style={{
            padding: 18,
            borderRadius: 14,
            backgroundColor: "#F5F7FF",
            border: "1px solid #DBE4FF",
            display: "grid",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 20 }}>
                {copy.homeGreetingPrefix}, {profile.displayName}
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: SIMEX_COLORS_LIGHT.textSecondary }}>
                {copy.dailyGoalLabel}: {homeFeed.dailyGoal.completedMinutesToday} / {homeFeed.dailyGoal.targetMinutes} min ·{" "}
                {homeFeed.dailyGoal.streakCount} day streak
              </p>
            </div>
            {homeFeed.continueLearning && (
              <button
                type="button"
                onClick={() => handleInspectCourse(homeFeed.continueLearning!.courseSlug)}
                style={{
                  minHeight: 40,
                  padding: "8px 14px",
                  borderRadius: 10,
                  border: "none",
                  backgroundColor: SIMEX_COLORS_LIGHT.brandPrimary,
                  color: "#FFF",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {copy.continueLearningTitle}: {homeFeed.continueLearning.courseTitle}
              </button>
            )}
          </div>

          {homeFeed.immersiveHighlights.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <strong style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.brandAccent }}>{copy.immersiveTitle}:</strong>
              {homeFeed.immersiveHighlights.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleInspectCourse(item.courseSlug)}
                  style={{
                    minHeight: 34,
                    padding: "4px 10px",
                    borderRadius: 999,
                    border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                    backgroundColor: "#FFF",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {item.title} ({item.supportsAr ? "3D + AR" : item.supportsSimulation ? "LAB" : "3D"})
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Search & Explore Header */}
      <div style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>{copy.exploreTitle}</h2>
          <span style={{ fontSize: 12, fontWeight: 600, color: SIMEX_COLORS_LIGHT.textSecondary }}>
            Context: {activeContextType} · {courses.length} courses
          </span>
        </div>

        <input
          placeholder={copy.searchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            minHeight: 44,
            padding: "10px 14px",
            borderRadius: 12,
            border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
            backgroundColor: SIMEX_COLORS_LIGHT.bgCanvas,
            fontSize: 14,
          }}
        />

        {/* Subject Chips */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setSelectedSubjectSlug("ALL")}
            style={{
              minHeight: 40,
              padding: "6px 14px",
              borderRadius: 999,
              border: `1px solid ${
                selectedSubjectSlug === "ALL" ? SIMEX_COLORS_LIGHT.brandPrimary : SIMEX_COLORS_LIGHT.borderSubtle
              }`,
              backgroundColor: selectedSubjectSlug === "ALL" ? SIMEX_COLORS_LIGHT.brandPrimary : "#FFF",
              color: selectedSubjectSlug === "ALL" ? "#FFF" : SIMEX_COLORS_LIGHT.textPrimary,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {copy.allSubjectsChip}
          </button>
          {subjects.map((sub) => {
            const active = selectedSubjectSlug === sub.slug;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubjectSlug(sub.slug)}
                style={{
                  minHeight: 40,
                  padding: "6px 14px",
                  borderRadius: 999,
                  border: `1px solid ${active ? sub.colorHex : SIMEX_COLORS_LIGHT.borderSubtle}`,
                  backgroundColor: active ? sub.colorHex : "#FFF",
                  color: active ? "#FFF" : SIMEX_COLORS_LIGHT.textPrimary,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {sub.title} ({sub.courseCount})
              </button>
            );
          })}
        </div>

        {/* Modality Filter Pills */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {MODALITY_FILTERS.map((m) => {
            const active = selectedModality === m.value;
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => setSelectedModality(m.value)}
                style={{
                  minHeight: 36,
                  padding: "4px 12px",
                  borderRadius: 8,
                  border: `1px solid ${active ? SIMEX_COLORS_LIGHT.brandAccent : SIMEX_COLORS_LIGHT.borderSubtle}`,
                  backgroundColor: active ? "#F5F3FF" : SIMEX_COLORS_LIGHT.bgCanvas,
                  color: active ? SIMEX_COLORS_LIGHT.brandAccent : SIMEX_COLORS_LIGHT.textSecondary,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && <p style={{ margin: 0, color: SIMEX_COLORS_LIGHT.semanticError, fontWeight: 600 }}>{errorMsg}</p>}
      {actionMsg && <p style={{ margin: 0, color: SIMEX_COLORS_LIGHT.semanticSuccess, fontWeight: 600 }}>{actionMsg}</p>}
      {loading && <p style={{ margin: 0, color: SIMEX_COLORS_LIGHT.textSecondary }}>Loading curriculum catalog...</p>}

      {/* Wave 2+ Professional Empty State */}
      {!loading && activeContextType === "PROFESSIONAL" && courses.length === 0 ? (
        <div
          style={{
            padding: 20,
            borderRadius: 12,
            backgroundColor: "#F5F3FF",
            border: "1px solid #DDD6FE",
          }}
        >
          <h3 style={{ margin: "0 0 6px", color: SIMEX_COLORS_LIGHT.brandAccent }}>{copy.emptyProfessionalTitle}</h3>
          <p style={{ margin: 0, fontSize: 14, color: SIMEX_COLORS_LIGHT.textSecondary }}>
            {copy.emptyProfessionalBody}
          </p>
        </div>
      ) : !loading && courses.length === 0 ? (
        <p style={{ margin: 0, color: SIMEX_COLORS_LIGHT.textSecondary }}>{copy.emptySearchTitle}</p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 14,
          }}
        >
          {courses.map((course) => (
            <article
              key={course.id}
              style={{
                border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                borderRadius: 14,
                padding: 16,
                backgroundColor: SIMEX_COLORS_LIGHT.bgCanvas,
                display: "grid",
                gap: 10,
                alignContent: "space-between",
              }}
            >
              <div style={{ display: "grid", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: course.subjectColorHex,
                      textTransform: "uppercase",
                    }}
                  >
                    {course.subjectTitle}
                  </span>
                  <span style={{ fontSize: 11, color: SIMEX_COLORS_LIGHT.textSecondary }}>
                    {course.lessonCount} lessons · {course.totalMinutes} min
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 16 }}>{course.title}</h3>
                <p style={{ margin: 0, fontSize: 13, color: SIMEX_COLORS_LIGHT.textSecondary }}>{course.summary}</p>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {course.modalities.map((mod) => (
                    <span
                      key={mod}
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 999,
                        backgroundColor: "#EEF2FF",
                        color: SIMEX_COLORS_LIGHT.brandPrimary,
                      }}
                    >
                      {mod}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => handleInspectCourse(course.slug)}
                  style={{
                    flex: 1,
                    minHeight: 40,
                    padding: "6px 10px",
                    borderRadius: 10,
                    border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                    backgroundColor: "#FFF",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {copy.viewChaptersButton}
                </button>
                <button
                  type="button"
                  onClick={() => handleEnroll(course.id)}
                  style={{
                    minHeight: 40,
                    padding: "6px 12px",
                    borderRadius: 10,
                    border: "none",
                    backgroundColor: course.isEnrolled
                      ? SIMEX_COLORS_LIGHT.semanticSuccess
                      : SIMEX_COLORS_LIGHT.brandPrimary,
                    color: "#FFF",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {course.isEnrolled ? copy.enrolledBadge : copy.enrollButton}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Course Details & Chapters Drilldown Panel */}
      {selectedCourseDetail && (
        <div
          style={{
            borderRadius: 14,
            border: `1px solid ${SIMEX_COLORS_LIGHT.brandPrimary}`,
            backgroundColor: "#FFFFFF",
            padding: 18,
            display: "grid",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div>
              <small style={{ color: SIMEX_COLORS_LIGHT.brandPrimary, fontWeight: 700 }}>
                {selectedCourseDetail.curriculumCodes.join(" · ") || selectedCourseDetail.contextType}
              </small>
              <h3 style={{ margin: "4px 0 0", fontSize: 18 }}>{selectedCourseDetail.title}</h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCourseDetail(null)}
              style={{
                minHeight: 36,
                padding: "4px 12px",
                borderRadius: 8,
                border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                backgroundColor: "#FFF",
                cursor: "pointer",
              }}
            >
              Close
            </button>
          </div>

          {selectedCourseDetail.chapters.map((ch) => (
            <div
              key={ch.id}
              style={{
                padding: 12,
                borderRadius: 10,
                backgroundColor: SIMEX_COLORS_LIGHT.bgCanvas,
                display: "grid",
                gap: 8,
              }}
            >
              <strong style={{ fontSize: 14 }}>
                {ch.title} ({ch.estimatedMinutes} min)
              </strong>
              {ch.lessons.map((ls) => (
                <div
                  key={ls.id}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    backgroundColor: "#FFF",
                    border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{ls.title}</div>
                    <small style={{ color: SIMEX_COLORS_LIGHT.textSecondary }}>{ls.summary}</small>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {ls.supports3d && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, backgroundColor: "#EEF2FF", color: SIMEX_COLORS_LIGHT.brandPrimary }}>
                        3D
                      </span>
                    )}
                    {ls.supportsAr && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, backgroundColor: "#F5F3FF", color: SIMEX_COLORS_LIGHT.brandAccent }}>
                        AR
                      </span>
                    )}
                    {ls.supportsSimulation && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, backgroundColor: "#ECFDF5", color: SIMEX_COLORS_LIGHT.semanticSuccess }}>
                        LAB
                      </span>
                    )}
                    <span style={{ fontSize: 11, color: SIMEX_COLORS_LIGHT.textSecondary }}>
                      {ls.estimatedMinutes} min
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
