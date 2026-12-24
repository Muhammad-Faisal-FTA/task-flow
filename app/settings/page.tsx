
// // app/settings/page.tsx
// "use client";

// import { useEffect, useState }      from "react";
// import { useRouter }                from "next/navigation";
// import { useAuth }                  from "@/hooks/useAuth";
// import { useCdfSettings }           from "@/hooks/useCdfSettings";
// import { usePushNotifications }     from "../../hooks/usePushNotifications";
// import { HeaderBar }                from "@/components/layout/HeaderBar";
// import { BottomNav }                from "@/components/layout/BottomNav";
// import {
//   Bell, Shield, ChevronRight,
//   LogOut, Trash2, BarChart2,
//   Moon, Info, Mail,
// } from "lucide-react";
// import { permission } from "process";

// // ─── Types ────────────────────────────────────────────────────────────────────
// interface SettingsRowProps {
//   icon:       React.ReactNode;
//   label:      string;
//   value?:     string;
//   onClick?:   () => void;
//   danger?:    boolean;
//   rightNode?: React.ReactNode;
// }

// interface SettingsSectionProps {
//   title:    string;
//   children: React.ReactNode;
// }

// // ─── Settings row ─────────────────────────────────────────────────────────────
// function SettingsRow({
//   icon, label, value, onClick, danger, rightNode,
// }: SettingsRowProps) {
//   return (
//     <button
//       onClick={onClick}
//       disabled={!onClick && !rightNode}
//       className="w-full flex items-center gap-3 active:scale-[0.99] transition-transform"
//       style={{
//         padding:         "13px 16px",
//         backgroundColor: "transparent",
//         border:          "none",
//         cursor:          onClick ? "pointer" : "default",
//         textAlign:       "left",
//       }}
//     >
//       <div
//         className="flex items-center justify-center rounded-[8px] flex-shrink-0"
//         style={{
//           width:           "34px",
//           height:          "34px",
//           backgroundColor: danger
//             ? "rgba(229,57,53,0.12)"
//             : "rgba(21,101,168,0.15)",
//           color: danger ? "var(--color-overdue)" : "var(--color-accent)",
//         }}
//       >
//         {icon}
//       </div>

//       <div className="flex-1 min-w-0">
//         <p style={{
//           fontSize:   "var(--text-base)",
//           fontWeight: 500,
//           color:      danger
//             ? "var(--color-overdue)"
//             : "var(--color-text-primary)",
//         }}>
//           {label}
//         </p>
//         {value && (
//           <p style={{
//             fontSize:  "var(--text-xs)",
//             color:     "var(--color-text-hint)",
//             marginTop: "1px",
//           }}>
//             {value}
//           </p>
//         )}
//       </div>

//       {rightNode ?? (onClick && (
//         <ChevronRight style={{
//           width:      "16px",
//           height:     "16px",
//           color:      "var(--color-text-hint)",
//           flexShrink: 0,
//         }} />
//       ))}
//     </button>
//   );
// }

// // ─── Settings section ─────────────────────────────────────────────────────────
// function SettingsSection({ title, children }: SettingsSectionProps) {
//   return (
//     <div style={{ marginBottom: "20px" }}>
//       <p style={{
//         fontSize:      "var(--text-xs)",
//         fontWeight:    700,
//         letterSpacing: "1.5px",
//         textTransform: "uppercase",
//         color:         "var(--color-text-accent)",
//         padding:       "0 16px 8px",
//       }}>
//         {title}
//       </p>
//       <div
//         className="rounded-card overflow-hidden"
//         style={{
//           backgroundColor: "var(--color-bg-card)",
//           border:          "1px solid var(--color-border-default)",
//         }}
//       >
//         {children}
//       </div>
//     </div>
//   );
// }

// // ─── Row divider ──────────────────────────────────────────────────────────────
// function RowDivider() {
//   return (
//     <div style={{
//       height:          "1px",
//       backgroundColor: "var(--color-border-default)",
//       margin:          "0 16px",
//       opacity:         0.5,
//     }} />
//   );
// }

// // ─── CDF Toggle row ───────────────────────────────────────────────────────────
// function CdfToggleRow() {
//   const { enabled, isLoading, isUpdating, toggle } = useCdfSettings();

//   return (
//     <div className="flex items-center gap-3" style={{ padding: "13px 16px" }}>
//       <div
//         className="flex items-center justify-center rounded-[8px] flex-shrink-0"
//         style={{
//           width:           "34px",
//           height:          "34px",
//           backgroundColor: enabled
//             ? "rgba(41,182,246,0.15)"
//             : "rgba(21,101,168,0.12)",
//           color: enabled ? "var(--color-today)" : "var(--color-text-hint)",
//         }}
//       >
//         <BarChart2 style={{ width: "16px", height: "16px" }} />
//       </div>

//       <div className="flex-1">
//         <p style={{
//           fontSize:   "var(--text-base)",
//           fontWeight: 500,
//           color:      "var(--color-text-primary)",
//         }}>
//           CDF Tracking
//         </p>
//         <p style={{
//           fontSize:  "var(--text-xs)",
//           color:     enabled ? "var(--color-today)" : "var(--color-text-hint)",
//           marginTop: "1px",
//         }}>
//           {isLoading
//             ? "Loading…"
//             : enabled
//             ? "Consistency · Discipline · Focus"
//             : "Tap to enable tracking"}
//         </p>
//       </div>

//       <button
//         onClick={toggle}
//         disabled={isLoading || isUpdating}
//         aria-label={enabled ? "Disable CDF" : "Enable CDF"}
//         style={{
//           position:        "relative",
//           width:           "50px",
//           height:          "28px",
//           borderRadius:    "14px",
//           backgroundColor: enabled
//             ? "var(--color-today)"
//             : "var(--color-bg-header)",
//           border:     `2px solid ${enabled
//             ? "var(--color-today)"
//             : "var(--color-border-default)"}`,
//           cursor:     isLoading || isUpdating ? "not-allowed" : "pointer",
//           transition: "background-color 0.25s ease, border-color 0.25s ease",
//           flexShrink: 0,
//           opacity:    isLoading || isUpdating ? 0.6 : 1,
//         }}
//       >
//         <div style={{
//           position:        "absolute",
//           top:             "2px",
//           left:            enabled ? "22px" : "2px",
//           width:           "20px",
//           height:          "20px",
//           borderRadius:    "50%",
//           backgroundColor: "#ffffff",
//           boxShadow:       "0 1px 4px rgba(0,0,0,0.3)",
//           transition:      "left 0.25s cubic-bezier(0.34,1.56,0.64,1)",
//         }} />
//       </button>
//     </div>
//   );
// }

// // ─── Notification toggle row ──────────────────────────────────────────────────
// function NotificationRow() {
//   // ← Hook called INSIDE component — correct
//   const {
//     permission,
//     isSubscribed,
//     isLoading: notifLoading,
//     subscribe,
//     unsubscribe,
//   } = usePushNotifications();

//   const value =
//     permission === "unsupported" ? "Not supported on this browser"     :
//     permission === "denied"      ? "Blocked — enable in browser settings" :
//     isSubscribed                 ? "On — notified at task due time"    :
//     "Off — tap to enable";

//   const handleClick =
//     permission === "unsupported" || permission === "denied"
//       ? undefined
//       : isSubscribed
//       ? unsubscribe
//       : subscribe;

//   const showToggle =
//     permission !== "unsupported" && permission !== "denied";

//   return (
//     <SettingsRow
//       icon={<Bell style={{ width: "16px", height: "16px" }} />}
//       label="Task Reminders"
//       value={value}
//       onClick={handleClick}
//       rightNode={
//         showToggle ? (
//           <div
//             style={{
//               width:           "44px",
//               height:          "26px",
//               borderRadius:    "13px",
//               backgroundColor: isSubscribed
//                 ? "var(--color-today)"
//                 : "var(--color-bg-header)",
//               border:     `1.5px solid ${isSubscribed
//                 ? "var(--color-today)"
//                 : "var(--color-border-default)"}`,
//               position:   "relative",
//               cursor:     notifLoading ? "not-allowed" : "pointer",
//               opacity:    notifLoading ? 0.6 : 1,
//               transition: "background-color 0.25s ease",
//               flexShrink: 0,
//             }}
//           >
//             <div style={{
//               position:        "absolute",
//               top:             "2px",
//               left:            isSubscribed ? "22px" : "2px",
//               width:           "18px",
//               height:          "18px",
//               borderRadius:    "50%",
//               backgroundColor: "#ffffff",
//               boxShadow:       "0 1px 4px rgba(0,0,0,0.3)",
//               transition:      "left 0.25s cubic-bezier(0.34,1.56,0.64,1)",
//             }} />
//           </div>
//         ) : undefined
//       }
//     />
//   );
// }

// // ─── Main page ────────────────────────────────────────────────────────────────
// export default function SettingsPage() {
//   const router = useRouter();
//   const { user, isAuthenticated, isLoading, logout } = useAuth();

//   const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
//   const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
//   const [isLoggingOut,      setIsLoggingOut]      = useState(false);

//   useEffect(() => {
//     if (!isLoading && !isAuthenticated) router.push("/login");
//   }, [isAuthenticated, isLoading, router]);

//   // Show spinner while auth loads
//   if (isLoading) {
//     return (
//       <div
//         className="flex items-center justify-center min-h-screen"
//         style={{ backgroundColor: "var(--color-bg-app)" }}
//       >
//         <div
//           className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
//           style={{ borderColor: "var(--color-primary)" }}
//         />
//       </div>
//     );
//   }

//   // Auth guard — redirect handled by useEffect above
//   // Return spinner instead of null so page doesn't flash blank
//   if (!isAuthenticated) {
//     return (
//       <div
//         className="flex items-center justify-center min-h-screen"
//         style={{ backgroundColor: "var(--color-bg-app)" }}
//       >
//         <div
//           className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
//           style={{ borderColor: "var(--color-primary)" }}
//         />
//       </div>
//     );
//   }

//   const handleLogout = async () => {
//     if (!showLogoutConfirm) {
//       setShowLogoutConfirm(true);
//       setTimeout(() => setShowLogoutConfirm(false), 3000);
//       return;
//     }
//     setIsLoggingOut(true);
//     await logout();
//     router.push("/login");
//   };

//   return (
//     <div style={{
//       minHeight:       "100dvh",
//       backgroundColor: "var(--color-bg-app)",
//       maxWidth:        "430px",
//       margin:          "0 auto",
//       display:         "flex",
//       flexDirection:   "column",
//     }}>
//       <HeaderBar
//         title="Settings"
//         showBack
//         onBack={() => router.push("/")}
//       />

//       <div
//         className="flex-1 overflow-y-auto scrollbar-hide"
//         style={{ padding: "20px 16px 16px" }}
//       >
//         {/* ── Profile card ──────────────────────────────────────────── */}
//         <div
//           className="flex items-center gap-4 rounded-card mb-5 px-4 py-4"
//           style={{
//             backgroundColor: "var(--color-bg-card)",
//             border:          "1px solid var(--color-border-default)",
//           }}
//         >
//           <div
//             className="flex items-center justify-center rounded-full flex-shrink-0"
//             style={{
//               width:           "52px",
//               height:          "52px",
//               backgroundColor: "var(--color-primary)",
//               fontSize:        "22px",
//               fontWeight:      700,
//               color:           "#ffffff",
//             }}
//           >
//             {user?.name?.charAt(0).toUpperCase() ?? "?"}
//           </div>

//           <div className="flex-1 min-w-0">
//             <p className="truncate" style={{
//               fontSize:   "var(--text-lg)",
//               fontWeight: 700,
//               color:      "var(--color-text-primary)",
//             }}>
//               {user?.name}
//             </p>
//             <p className="truncate" style={{
//               fontSize: "var(--text-sm)",
//               color:    "var(--color-text-hint)",
//             }}>
//               {user?.email}
//             </p>
//             <div className="flex items-center gap-1 mt-1">
//               <div className="w-1.5 h-1.5 rounded-full" style={{
//                 backgroundColor: user?.isVerified
//                   ? "var(--color-success)"
//                   : "var(--color-warning)",
//               }} />
//               <span style={{
//                 fontSize: "var(--text-xs)",
//                 color:    user?.isVerified
//                   ? "var(--color-success)"
//                   : "var(--color-warning)",
//               }}>
//                 {user?.isVerified ? "Verified" : "Not verified"}
//               </span>
//             </div>
//           </div>
//         </div>

//         {/* ── CDF Tracking ──────────────────────────────────────────── */}
//         <SettingsSection title="CDF Tracking">
//           <CdfToggleRow />
//           <RowDivider />
//           <SettingsRow
//             icon={<BarChart2 style={{ width: "16px", height: "16px" }} />}
//             label="View CDF Dashboard"
//             value="Scores · History · Streaks"
//             onClick={() => router.push("/cdf")}
//           />
//         </SettingsSection>

//         {/* ── Notifications ─────────────────────────────────────────── */}
//        <SettingsSection title="Notifications">
//         <SettingsRow
//           icon={<Bell style={{ width: "16px", height: "16px" }} />}
//           label="Task Reminders"
//           value={
//             permission === "unsupported" ? "Not supported on this browser" :
//             permission === "denied"      ? "Blocked — enable in browser settings" :
//             isSubscribed                 ? "On — you'll be notified at task due time" :
//             "Off — tap to enable"
//           }
//           onClick={
//             permission === "unsupported" || permission === "denied"
//               ? undefined
//               : isSubscribed
//               ? unsubscribe
//               : subscribe
//           }
//           rightNode={
//             permission !== "unsupported" && permission !== "denied" ? (
//               <div
//                 style={{
//                   width:           "44px",
//             height:          "26px",
//             borderRadius:    "13px",
//             backgroundColor: isSubscribed
//               ? "var(--color-today)"
//               : "var(--color-bg-header)",
//             border:          `1.5px solid ${isSubscribed
//               ? "var(--color-today)"
//               : "var(--color-border-default)"}`,
//             position:        "relative",
//             cursor:          notifLoading ? "not-allowed" : "pointer",
//             opacity:         notifLoading ? 0.6 : 1,
//             transition:      "background-color 0.25s ease",
//             flexShrink:      0,
//           }}
//           onClick={isSubscribed ? unsubscribe : subscribe}
//         >
//           <div style={{
//             position:        "absolute",
//             top:             "2px",
//             left:            isSubscribed ? "18px" : "2px",
//             width:           "18px",
//             height:          "18px",
//             borderRadius:    "50%",
//             backgroundColor: "#ffffff",
//             boxShadow:       "0 1px 4px rgba(0,0,0,0.3)",
//             transition:      "left 0.25s cubic-bezier(0.34,1.56,0.64,1)",
//           }} />
//         </div>
//       ) : undefined
//     }
//   />
// </SettingsSection>

//         {/* ── Account ───────────────────────────────────────────────── */}
//         <SettingsSection title="Account">
//           <SettingsRow
//             icon={<Shield style={{ width: "16px", height: "16px" }} />}
//             label="Change Password"
//             onClick={() => router.push("/forgot-password")}
//           />
//           <RowDivider />
//           <SettingsRow
//             icon={<Mail style={{ width: "16px", height: "16px" }} />}
//             label="Email"
//             value={user?.email ?? ""}
//           />
//         </SettingsSection>

//         {/* ── App ───────────────────────────────────────────────────── */}
//         <SettingsSection title="App">
//           <SettingsRow
//             icon={<Moon style={{ width: "16px", height: "16px" }} />}
//             label="Theme"
//             value="Dark (default)"
//           />
//           <RowDivider />
//           <SettingsRow
//             icon={<Info style={{ width: "16px", height: "16px" }} />}
//             label="Version"
//             value="TaskFlow v1.0.0"
//           />
//         </SettingsSection>

//         {/* ── Account Actions ───────────────────────────────────────── */}
//         <SettingsSection title="Account Actions">
//           <SettingsRow
//             icon={<LogOut style={{ width: "16px", height: "16px" }} />}
//             label={
//               showLogoutConfirm ? "Tap again to confirm logout" :
//               isLoggingOut      ? "Logging out…"                :
//               "Log Out"
//             }
//             danger={showLogoutConfirm}
//             onClick={handleLogout}
//           />
//           <RowDivider />
//           <SettingsRow
//             icon={<Trash2 style={{ width: "16px", height: "16px" }} />}
//             label={
//               showDeleteConfirm
//                 ? "Are you sure? This cannot be undone"
//                 : "Delete Account"
//             }
//             danger
//             onClick={() => {
//               if (!showDeleteConfirm) {
//                 setShowDeleteConfirm(true);
//                 setTimeout(() => setShowDeleteConfirm(false), 4000);
//               }
//             }}
//           />
//         </SettingsSection>
//       </div>

//       <BottomNav
//         screen="settings"
//         hasOverdue={false}
//         quickAddOpen={false}
//         onHome={() => router.push("/")}
//         onAdd={() => router.push("/")}
//         onLists={() => router.push("/")}
//         onSettings={() => {}}
//       />
//     </div>
//   );
// }

// app/settings/page.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter }                from "next/navigation";
import { useAuth }                  from "@/hooks/useAuth";
import { useCdfSettings }           from "@/hooks/useCdfSettings";
import { HeaderBar }                from "@/components/layout/HeaderBar";
import { BottomNav }                from "@/components/layout/BottomNav";
import { SidebarNav }               from "@/components/layout/SidebarNav";
import { useTheme }                 from "@/hooks/useTheme";
import { THEME_NAMES }              from "@/lib/themes";
import {
  Bell, Shield, ChevronRight, ChevronDown, Users,
  LogOut, Trash2, BarChart2,
  Moon, Info, Mail, Clock3,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface SettingsRowProps {
  icon:       React.ReactNode;
  label:      string;
  value?:     string;
  onClick?:   () => void;
  danger?:    boolean;
  rightNode?: React.ReactNode;
}

interface SettingsSectionProps {
  title:    string;
  children: React.ReactNode;
}

// ─── Settings row ─────────────────────────────────────────────────────────────
function SettingsRow({
  icon, label, value, onClick, danger, rightNode,
}: SettingsRowProps) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick && !rightNode}
      className="w-full flex items-center gap-3 active:scale-[0.99] transition-transform"
      style={{
        padding:         "13px 16px",
        backgroundColor: "transparent",
        border:          "none",
        cursor:          onClick ? "pointer" : "default",
        textAlign:       "left",
      }}
    >
      <div
        className="flex items-center justify-center rounded-[8px] flex-shrink-0"
        style={{
          width:           "34px",
          height:          "34px",
          backgroundColor: danger
            ? "rgba(229,57,53,0.12)"
            : "rgba(21,101,168,0.15)",
          color: danger ? "var(--color-overdue)" : "var(--color-accent)",
        }}
      >
        {icon}
      </div>

      <div className="flex-1 min-w-0">
        <p style={{
          fontSize:   "var(--text-base)",
          fontWeight: 500,
          color:      danger
            ? "var(--color-overdue)"
            : "var(--color-text-primary)",
        }}>
          {label}
        </p>
        {value && (
          <p style={{
            fontSize:  "var(--text-xs)",
            color:     "var(--color-text-hint)",
            marginTop: "1px",
          }}>
            {value}
          </p>
        )}
      </div>

      {rightNode ?? (onClick && (
        <ChevronRight style={{
          width:      "16px",
          height:     "16px",
          color:      "var(--color-text-hint)",
          flexShrink: 0,
        }} />
      ))}
    </button>
  );
}

// ─── Settings section ─────────────────────────────────────────────────────────
function SettingsSection({ title, children }: SettingsSectionProps) {
  return (
    <div style={{ marginBottom: "20px" }}>
      <p style={{
        fontSize:      "var(--text-xs)",
        fontWeight:    700,
        letterSpacing: "1.5px",
        textTransform: "uppercase",
        color:         "var(--color-text-accent)",
        padding:       "0 16px 8px",
      }}>
        {title}
      </p>
      <div
        className="rounded-card"
        style={{
          backgroundColor: "var(--color-bg-card)",
          border:          "1px solid var(--color-border-default)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Row divider ──────────────────────────────────────────────────────────────
function RowDivider() {
  return (
    <div style={{
      height:          "1px",
      backgroundColor: "var(--color-border-default)",
      margin:          "0 16px",
      opacity:         0.5,
    }} />
  );
}

function EmailReportRow() {
  const { getAccessToken, user } = useAuth();
  const [enabled, setEnabled] = useState(true);
  const [sendTime, setSendTime] = useState("06:00");
  const [timezone, setTimezone] = useState("Asia/Karachi");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        const response = await fetch("/api/email-report", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const body = await response.json();
        if (active && response.ok) {
          setEnabled(body.data.enabled);
          setSendTime(body.data.sendTime);
          setTimezone(body.data.timezone);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [getAccessToken]);

  const save = async (nextEnabled = enabled, nextTime = sendTime, nextTimezone = timezone) => {
    setIsSaving(true);
    setMessage("");
    try {
      const token = await getAccessToken();
      const response = await fetch("/api/email-report", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          enabled: nextEnabled,
          sendTime: nextTime,
          timezone: nextTimezone,
        }),
      });
      if (!response.ok) throw new Error("SAVE_FAILED");
      setMessage("Saved");
    } catch {
      setMessage("Could not save");
    } finally {
      setIsSaving(false);
    }
  };

  const sendNow = async () => {
    setIsSending(true);
    setMessage("");
    try {
      const token = await getAccessToken();
      const response = await fetch("/api/email-report", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const body = await response.json().catch(() => null);
      if (response.ok) {
        setMessage("Report sent");
      } else if (body?.reason === "EMAIL_SERVICE_DISABLED") {
        setMessage("Email delivery is disabled by the administrator");
      } else if (body?.reason === "USER_NOT_FOUND") {
        setMessage("Account email could not be found");
      } else if (body?.reason === "MAILER_NOT_CONFIGURED") {
        setMessage("SMTP is not configured");
      } else if (body?.reason === "EMAIL_DELIVERY_FAILED") {
        setMessage("SMTP rejected or failed the delivery");
      } else if (body?.reason && body.reason !== "UNKNOWN") {
        setMessage(`Failed: ${body.reason}`);
      } else {
        setMessage(body?.error ?? "Could not send report");
      }
    } catch {
      setMessage("Could not send report");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div style={{ padding: "13px 16px" }}>
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-[8px]" style={{ backgroundColor: "rgba(21,101,168,0.15)", color: "var(--color-accent)" }}>
          <Clock3 style={{ width: "16px", height: "16px" }} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium" style={{ color: "var(--color-text-primary)", fontSize: "var(--text-base)" }}>Daily email report</p>
          <p style={{ color: "var(--color-text-hint)", fontSize: "var(--text-xs)" }}>
            Sent to {user?.email ?? "your account email"}
          </p>
        </div>
        <button
          type="button"
          disabled={isLoading || isSaving}
          aria-label={enabled ? "Disable daily email report" : "Enable daily email report"}
          onClick={() => {
            const next = !enabled;
            setEnabled(next);
            void save(next);
          }}
          className="relative h-7 w-11 flex-shrink-0 rounded-full"
          style={{ backgroundColor: enabled ? "var(--color-today)" : "var(--color-bg-header)", border: "1.5px solid var(--color-border-default)" }}
        >
          <span className="absolute top-1 h-5 w-5 rounded-full bg-white transition-all" style={{ left: enabled ? "21px" : "3px" }} />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label style={{ fontSize: "var(--text-xs)", color: "var(--color-text-hint)" }}>
          Send time
          <input
            type="time"
            value={sendTime}
            disabled={isLoading || isSaving}
            onChange={(event) => setSendTime(event.target.value)}
            onBlur={() => void save(enabled, sendTime, timezone)}
            className="auth-input mt-1 w-full"
          />
        </label>
        <label style={{ fontSize: "var(--text-xs)", color: "var(--color-text-hint)" }}>
          Timezone
          <input
            value={timezone}
            disabled={isLoading || isSaving}
            onChange={(event) => setTimezone(event.target.value)}
            onBlur={() => void save(enabled, sendTime, timezone)}
            className="auth-input mt-1 w-full"
            placeholder="Asia/Karachi"
          />
        </label>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-hint)" }}>{message}</span>
        <button
          type="button"
          disabled={isSending}
          onClick={() => void sendNow()}
          className="rounded-btn px-3 py-2 font-semibold"
          style={{ color: "var(--color-primary)", backgroundColor: "rgba(21,101,168,0.12)", fontSize: "var(--text-xs)" }}
        >
          {isSending ? "Sending…" : "Send now"}
        </button>
      </div>
    </div>
  );
}

// ─── CDF Toggle row ───────────────────────────────────────────────────────────
function CdfToggleRow() {
  const { enabled, isLoading, isUpdating, toggle } = useCdfSettings();

  return (
    <div className="flex items-center gap-3" style={{ padding: "13px 16px" }}>
      <div
        className="flex items-center justify-center rounded-[8px] flex-shrink-0"
        style={{
          width:           "34px",
          height:          "34px",
          backgroundColor: enabled
            ? "rgba(41,182,246,0.15)"
            : "rgba(21,101,168,0.12)",
          color: enabled ? "var(--color-today)" : "var(--color-text-hint)",
        }}
      >
        <BarChart2 style={{ width: "16px", height: "16px" }} />
      </div>

      <div className="flex-1">
        <p style={{
          fontSize:   "var(--text-base)",
          fontWeight: 500,
          color:      "var(--color-text-primary)",
        }}>
          CDF Tracking
        </p>
        <p style={{
          fontSize:  "var(--text-xs)",
          color:     enabled ? "var(--color-today)" : "var(--color-text-hint)",
          marginTop: "1px",
        }}>
          {isLoading
            ? "Loading…"
            : enabled
            ? "Consistency · Discipline · Focus"
            : "Tap to enable tracking"}
        </p>
      </div>

      <button
        onClick={toggle}
        disabled={isLoading || isUpdating}
        aria-label={enabled ? "Disable CDF" : "Enable CDF"}
        style={{
          position:        "relative",
          width:           "50px",
          height:          "28px",
          borderRadius:    "14px",
          backgroundColor: enabled
            ? "var(--color-today)"
            : "var(--color-bg-header)",
          border:     `2px solid ${enabled
            ? "var(--color-today)"
            : "var(--color-border-default)"}`,
          cursor:     isLoading || isUpdating ? "not-allowed" : "pointer",
          transition: "background-color 0.25s ease, border-color 0.25s ease",
          flexShrink: 0,
          opacity:    isLoading || isUpdating ? 0.6 : 1,
        }}
      >
        <div style={{
          position:        "absolute",
          top:             "2px",
          left:            enabled ? "22px" : "2px",
          width:           "20px",
          height:          "20px",
          borderRadius:    "50%",
          backgroundColor: "#ffffff",
          boxShadow:       "0 1px 4px rgba(0,0,0,0.3)",
          transition:      "left 0.25s cubic-bezier(0.34,1.56,0.64,1)",
        }} />
      </button>
    </div>
  );
}

function ThemeRow() {
  const { theme, setTheme, labels } = useTheme();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div
        className="flex h-[34px] w-[34px] flex-shrink-0 items-center justify-center rounded-[8px]"
        style={{
          backgroundColor: "rgba(21,101,168,0.15)",
          color: "var(--color-accent)",
        }}
      >
        <Moon style={{ width: "16px", height: "16px" }} />
      </div>
      <div className="min-w-0 flex-1">
        <p style={{
          fontSize: "var(--text-base)",
          fontWeight: 500,
          color: "var(--color-text-primary)",
        }}>
          Theme
        </p>
        <p style={{
          fontSize: "var(--text-xs)",
          color: "var(--color-text-hint)",
          marginTop: "1px",
        }}>
          {labels[theme]}
        </p>
      </div>
      <div ref={menuRef} className="relative max-w-[46%] flex-shrink-0">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-label="Choose theme"
          aria-haspopup="listbox"
          aria-expanded={open}
          className="flex min-w-[150px] items-center justify-between gap-2 rounded-[8px] px-2 py-2 text-sm"
          style={{
            backgroundColor: "var(--color-bg-card)",
            color: "var(--color-text-primary)",
            border: "1px solid var(--color-border-default)",
          }}
        >
          <span className="truncate">{labels[theme]}</span>
          <ChevronDown
            style={{ width: "14px", height: "14px", flexShrink: 0 }}
            className={open ? "rotate-180 transition-transform" : "transition-transform"}
          />
        </button>

        {open && (
          <div
            role="listbox"
            aria-label="Themes"
            className="absolute right-0 top-[calc(100%+6px)] z-50 max-h-[110px] min-w-[200px] overflow-y-auto rounded-[10px] p-1 shadow-lg"
            style={{
              backgroundColor: "var(--color-bg-card)",
              border: "1px solid var(--color-border-default)",
              boxShadow: "var(--shadow-dialog)",
            }}
          >
            {THEME_NAMES.map((name) => (
              <button
                key={name}
                type="button"
                role="option"
                aria-selected={theme === name}
                onClick={() => {
                  setTheme(name);
                  setOpen(false);
                }}
                className="w-full rounded-[7px] px-3 py-2 text-left text-sm"
                style={
                  theme === name
                    ? {
                        backgroundColor: "var(--color-primary)",
                        color: "#FFFFFF",
                      }
                    : {
                        backgroundColor: "transparent",
                        color: "var(--color-text-primary)",
                      }
                }
              >
                {labels[name]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Notification toggle row ──────────────────────────────────────────────────
function NotificationRow() {
  return (
    <SettingsRow
      icon={<Bell style={{ width: "16px", height: "16px" }} />}
      label="In-app task reminders"
      value="On while TaskFlow is open — no browser permission needed"
    />
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isLoggingOut,      setIsLoggingOut]      = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push("/login");
  }, [isAuthenticated, isLoading, router]);

  // Show spinner while auth loads
  if (isLoading) {
    return (
      <div
        className="flex items-center justify-center min-h-screen"
        style={{ backgroundColor: "var(--color-bg-app)" }}
      >
        <div
          className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: "var(--color-primary)" }}
        />
      </div>
    );
  }

  // Auth guard — redirect handled by useEffect above
  // Return spinner instead of null so page doesn't flash blank
  if (!isAuthenticated) {
    return (
      <div
        className="flex items-center justify-center min-h-screen"
        style={{ backgroundColor: "var(--color-bg-app)" }}
      >
        <div
          className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: "var(--color-primary)" }}
        />
      </div>
    );
  }

  const handleLogout = async () => {
    if (!showLogoutConfirm) {
      setShowLogoutConfirm(true);
      setTimeout(() => setShowLogoutConfirm(false), 3000);
      return;
    }
    setIsLoggingOut(true);
    await logout();
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen w-full" style={{ backgroundColor: "var(--color-bg-app)" }}>
      <div className="hidden md:block flex-shrink-0">
        <SidebarNav
          screen="settings"
          hasOverdue={false}
          quickAddOpen={false}
          onHome={() => router.push("/")}
          onAdd={() => router.push("/")}
          onLists={() => router.push("/")}
          onSettings={() => {}}
        />
      </div>

      <main className="flex min-w-0 flex-1 flex-col">
        <HeaderBar
          title="Settings"
          showBack
          onBack={() => router.push("/")}
        />

        <div
          className="flex-1 overflow-y-auto scrollbar-hide"
          style={{ padding: "20px 16px 16px" }}
        >
          <div className="mx-auto w-full max-w-4xl">
        {/* ── Profile card ──────────────────────────────────────────── */}
        <div
          className="flex items-center gap-4 rounded-card mb-5 px-4 py-4"
          style={{
            backgroundColor: "var(--color-bg-card)",
            border:          "1px solid var(--color-border-default)",
          }}
        >
          <div
            className="flex items-center justify-center rounded-full flex-shrink-0"
            style={{
              width:           "52px",
              height:          "52px",
              backgroundColor: "var(--color-primary)",
              fontSize:        "22px",
              fontWeight:      700,
              color:           "#ffffff",
            }}
          >
            {user?.name?.charAt(0).toUpperCase() ?? "?"}
          </div>

          <div className="flex-1 min-w-0">
            <p className="truncate" style={{
              fontSize:   "var(--text-lg)",
              fontWeight: 700,
              color:      "var(--color-text-primary)",
            }}>
              {user?.name}
            </p>
            <p className="truncate" style={{
              fontSize: "var(--text-sm)",
              color:    "var(--color-text-hint)",
            }}>
              {user?.email}
            </p>
            <div className="flex items-center gap-1 mt-1">
              <div className="w-1.5 h-1.5 rounded-full" style={{
                backgroundColor: user?.isVerified
                  ? "var(--color-success)"
                  : "var(--color-warning)",
              }} />
              <span style={{
                fontSize: "var(--text-xs)",
                color:    user?.isVerified
                  ? "var(--color-success)"
                  : "var(--color-warning)",
              }}>
                {user?.isVerified ? "Verified" : "Not verified"}
              </span>
            </div>
          </div>
        </div>

        {/* ── CDF Tracking ──────────────────────────────────────────── */}
        <SettingsSection title="CDF Tracking">
          <CdfToggleRow />
          <RowDivider />
          <SettingsRow
            icon={<BarChart2 style={{ width: "16px", height: "16px" }} />}
            label="View CDF Dashboard"
            value="Scores · History · Streaks"
            onClick={() => router.push("/cdf")}
          />
        </SettingsSection>

        {/* ── Notifications ─────────────────────────────────────────── */}
        <SettingsSection title="Notifications">
          <NotificationRow />
        </SettingsSection>

        <SettingsSection title="Email reports">
          <EmailReportRow />
        </SettingsSection>

        {/* ── Task sharing ──────────────────────────────────────────── */}
        <SettingsSection title="Task sharing">
          <SettingsRow
            icon={<Users style={{ width: "16px", height: "16px" }} />}
            label="Sharing permissions and invitations"
            value="Choose who may share tasks with you"
            onClick={() => router.push("/sharing")}
          />
        </SettingsSection>

        {/* ── Account ───────────────────────────────────────────────── */}
        <SettingsSection title="Account">
          <SettingsRow
            icon={<Shield style={{ width: "16px", height: "16px" }} />}
            label="Change Password"
            onClick={() => router.push("/forgot-password")}
          />
          <RowDivider />
          <SettingsRow
            icon={<Mail style={{ width: "16px", height: "16px" }} />}
            label="Email"
            value={user?.email ?? ""}
          />
        </SettingsSection>

        {/* ── App ───────────────────────────────────────────────────── */}
        <SettingsSection title="App">
          <ThemeRow />
          <RowDivider />
          <SettingsRow
            icon={<Info style={{ width: "16px", height: "16px" }} />}
            label="Version"
            value="TaskFlow v1.0.0"
          />
        </SettingsSection>

          {/* ── Account Actions ───────────────────────────────────────── */}
          <SettingsSection title="Account Actions">
          <SettingsRow
            icon={<LogOut style={{ width: "16px", height: "16px" }} />}
            label={
              showLogoutConfirm ? "Tap again to confirm logout" :
              isLoggingOut      ? "Logging out…"                :
              "Log Out"
            }
            danger={showLogoutConfirm}
            onClick={handleLogout}
          />
          <RowDivider />
          <SettingsRow
            icon={<Trash2 style={{ width: "16px", height: "16px" }} />}
            label={
              showDeleteConfirm
                ? "Are you sure? This cannot be undone"
                : "Delete Account"
            }
            danger
            onClick={() => {
              if (!showDeleteConfirm) {
                setShowDeleteConfirm(true);
                setTimeout(() => setShowDeleteConfirm(false), 4000);
              }
            }}
          />
            </SettingsSection>
          </div>
        </div>

        <div className="md:hidden">
          <BottomNav
            screen="settings"
            hasOverdue={false}
            quickAddOpen={false}
            onHome={() => router.push("/")}
            onAdd={() => router.push("/")}
            onLists={() => router.push("/")}
            onSettings={() => {}}
          />
        </div>
      </main>
    </div>
  );
}
