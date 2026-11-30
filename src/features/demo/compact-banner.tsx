import { useEffect, useState } from "react";
import { CalendarDays, Sun, Sunset, Moon, LogOut } from "lucide-react";
import { getHomeBannerTime } from "./home-banner-time";
export function CompactBanner() {
  const [clock,setClock]=useState(()=>getHomeBannerTime(new Date()));
  useEffect(()=>{const t=setInterval(()=>setClock(getHomeBannerTime(new Date())),30000);return()=>clearInterval(t);},[]);
  const Icon=clock.period==='evening'?Moon:clock.period==='afternoon'?Sunset:Sun;
  return <header className="compact-home-banner"><div className="compact-banner-inner"><div className="compact-welcome"><Icon size={21}/><div><span>{clock.greeting}</span><strong>Nguyễn Minh Đức</strong></div></div><div className="compact-account"><div className="compact-date"><CalendarDays size={18}/><time dateTime={clock.dateTime}>{clock.dateLabel}</time></div><details className="compact-profile"><summary aria-label="Mở menu tài khoản học viên"><img src="/images/student-avatar.jpg" alt="Ảnh đại diện Nguyễn Minh Đức" /></summary><div className="compact-profile-menu"><strong>Nguyễn Minh Đức</strong><span>Học viên ECORP</span><button disabled><LogOut size={16}/>Đăng xuất</button><small>Tài khoản mẫu · Chưa có phiên đăng nhập LMS</small></div></details></div></div></header>;
}
