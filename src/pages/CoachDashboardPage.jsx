import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import { School, Users, Sparkles, Eye, FileText, Lock, Pencil } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../contexts/AuthContext";
import { useViewAs } from "../contexts/ViewAsContext";
import { shouldLoadLiveRoleData } from "../lib/viewAs.js";
import { fetchCoachOverview } from "../lib/coachApi";
import CoachPerformanceSection from "../components/CoachPerformanceSection.jsx";
import InfoTip from "../components/InfoTip.jsx";
import { presetRange } from "../lib/talkMetrics.js";
import { scanStats, useCoachClassroomScan } from "../lib/coachClassroomScan.js";

const TIER_LABEL = {
    none: { text: "Charts off", badge: "badge-ghost", icon: Lock },
    aggregate: { text: "Talk data", badge: "badge-success", icon: Eye },
    transcripts: { text: "Talk data + transcripts", badge: "badge-success", icon: FileText },
};

const CoachDashboardPage = () => {
    const { user } = useAuth();
    const { isPreviewing } = useViewAs();
    const [teachers, setTeachers] = useState([]);
    const [classrooms, setClassrooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const scan = useCoachClassroomScan(classrooms);
    const applyScanPreset = (preset) => {
        const next = presetRange(preset);
        scan.setStart(next.start);
        scan.setEnd(next.end);
    };

    const breadcrumbs = [{ label: "Dashboard", href: "/home" }];

    const load = useCallback(async () => {
        try {
            setLoading(true);
            const data = await fetchCoachOverview();
            setTeachers(data.teachers || []);
            setClassrooms((data.classrooms || []).filter((room) => {
                const tier = room.accessTier;
                return tier === "aggregate" || tier === "transcripts";
            }));
        } catch (error) {
            console.error("Error loading coach overview:", error);
            toast.error(error.response?.data?.message || "Failed to load your dashboard");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!shouldLoadLiveRoleData(isPreviewing)) {
            setTeachers([]);
            setClassrooms([]);
            setLoading(false);
            return;
        }
        load();
    }, [load, isPreviewing]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="p-4 sm:p-6">
                <div className="mb-8 flex items-center gap-4">
                    <div className="bg-gradient-to-br from-primary to-secondary p-3 rounded-xl">
                        <Sparkles className="w-8 h-8 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-base-content">
                            Welcome back, {user?.name?.split(" ")[0] || "Coach"}!
                        </h1>
                        <p className="text-base-content/70 mt-1">
                            Review classroom talk data for the teachers you coach.
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-16">
                        <span className="loading loading-spinner loading-lg text-primary" />
                    </div>
                ) : (
                    <>
                        <CoachPerformanceSection
                            coachId={user?.id}
                            enabled={!isPreviewing}
                            emptyTeachersMessage={
                                isPreviewing
                                    ? "Coaches see one combined chart for every teacher assigned to them. This is a general preview — no assignments are listed."
                                    : "No teachers are assigned to you yet. Invite a teacher from People → Teachers, or wait for an administrator to assign one."
                            }
                        />
                        <div className="mb-8">
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <Users className="w-5 h-5 text-primary" />
                                My Teachers
                            </h2>
                            {teachers.length === 0 ? (
                                <div className="card bg-base-100 shadow border border-dashed border-base-300">
                                    <div className="card-body items-center text-center py-10">
                                        <p className="text-base-content/70 max-w-md">
                                            {isPreviewing
                                                ? "Coaches see the teachers an administrator assigned to them. This is a general preview — no assignments are listed."
                                                : "No teachers are assigned to you yet. Invite a teacher from People → Teachers, or wait for an administrator to assign one."}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {teachers.map((t) => (
                                        <div key={t.id} className="badge badge-lg badge-outline py-4 gap-2">
                                            {t.name}
                                            {t.center && <span className="text-base-content/50">· {t.center}</span>}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div>
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <School className="w-5 h-5 text-primary" />
                                Classrooms
                                <InfoTip helpKey="metric.coachScan" />
                            </h2>
                            {classrooms.length > 0 && (
                                <div className="grid grid-cols-2 gap-x-2 gap-y-2 mb-4 w-full min-w-0 sm:flex sm:flex-wrap sm:items-end">
                                    <label className="form-control min-w-0">
                                        <span className="label-text text-xs inline-flex items-center gap-1 whitespace-nowrap">From <InfoTip helpKey="metric.dateRange" /></span>
                                        <input type="date" className="input input-bordered input-sm w-full min-w-0" value={scan.start} onChange={(event) => scan.setStart(event.target.value)} />
                                    </label>
                                    <label className="form-control min-w-0">
                                        <span className="label-text text-xs">To</span>
                                        <input type="date" className="input input-bordered input-sm w-full min-w-0" value={scan.end} onChange={(event) => scan.setEnd(event.target.value)} />
                                    </label>
                                    <div className="col-span-2 grid grid-cols-2 gap-1 sm:contents">
                                        <button type="button" className="btn btn-ghost btn-sm w-full sm:w-auto" onClick={() => applyScanPreset("this-week")}>This week</button>
                                        <button type="button" className="btn btn-ghost btn-sm w-full sm:w-auto" onClick={() => applyScanPreset("this-month")}>This month</button>
                                        <button type="button" className="btn btn-ghost btn-sm w-full sm:w-auto" onClick={() => applyScanPreset("this-school-year")}>This school year</button>
                                        <button type="button" className="btn btn-ghost btn-sm w-full sm:w-auto" onClick={() => applyScanPreset("all")}>All</button>
                                    </div>
                                </div>
                            )}
                            {classrooms.length === 0 ? (
                                <div className="card bg-base-100 shadow border border-dashed border-base-300">
                                    <div className="card-body items-center text-center py-10">
                                        <p className="text-base-content/70 max-w-md">
                                            {isPreviewing
                                                ? "Coaches see classrooms for the teachers they supervise. This is a general preview — no classrooms are listed."
                                                : "No open classrooms yet. Charts appear here when you supervise a classroom teacher and access has not been turned off."}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                                    {classrooms.map((room) => {
                                        const tier = TIER_LABEL[room.accessTier] || TIER_LABEL.aggregate;
                                        const TierIcon = tier.icon;
                                        const stats = scanStats(scan.byRoom[room.id], scan.start, scan.end);
                                        const showNumber = (value) => (value == null ? "—" : value);
                                        return (
                                            <div key={room.id} className="card bg-base-100 shadow-xl border border-base-200">
                                                <div className="card-body">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <h3 className="card-title text-lg">{room.name}</h3>
                                                        <span className={`badge ${tier.badge} gap-1 whitespace-nowrap`}>
                                                            <TierIcon className="w-3 h-3" />
                                                            {tier.text}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-base-content/60">{room.center}</p>
                                                    <p className="text-sm text-base-content/70">
                                                        Lead: {room.leadTeacher?.name || "—"}
                                                        {room.assistantTeacher?.name
                                                            ? ` · Assistant: ${room.assistantTeacher.name}`
                                                            : ""}
                                                    </p>
                                                    {room.accessTier === "none" || room.accessTier === "requested" ? null : stats.status === "reversed" ? (
                                                        <p className="text-sm text-base-content/70">Pick an end date on or after the start date.</p>
                                                    ) : stats.status === "unavailable" ? (
                                                        <p className="text-sm text-base-content/70">Talk data unavailable for these dates.</p>
                                                    ) : stats.status === "loading" ? (
                                                        <p className="text-sm text-base-content/60">Loading talk data…</p>
                                                    ) : (
                                                        <ul className="text-sm space-y-1">
                                                            <li>{stats.recordings} recording{stats.recordings === 1 ? "" : "s"}</li>
                                                            <li>Why/how questions per minute {showNumber(stats.whyHow)}</li>
                                                            <li>What/when/where questions per minute {showNumber(stats.whatWhenWhere)}</li>
                                                            <li>Different words per minute {showNumber(stats.differentWords)}</li>
                                                            <li>Most recorded activity {stats.top || "—"}</li>
                                                        </ul>
                                                    )}
                                                    <div className="card-actions justify-end mt-2">
                                                        <Link
                                                            to={`/classrooms/${room.id}/edit`}
                                                            className="btn btn-outline btn-sm gap-2"
                                                            aria-label={`Edit ${room.name || "classroom"}`}
                                                        >
                                                            <Pencil className="w-4 h-4" />
                                                            Edit
                                                        </Link>
                                                        <Link
                                                            to={`/classrooms/${room.id}`}
                                                            className="btn btn-primary btn-sm gap-2"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                            View Talk Data
                                                        </Link>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </AppLayout>
    );
};

export default CoachDashboardPage;
