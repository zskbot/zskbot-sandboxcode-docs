import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Code2, Globe, Mail, ShieldCheck } from "lucide-react";
type Mode = "login" | "register" | "forgot" | "reset" | "verify";
type Props = { api: string; loading: boolean; error: string; onSuccess: (token: string) => void };
export default function AuthScreen({ api, loading, error: apiError, onSuccess }: Props) {
  const [mode, setMode] = useState<Mode>(() => new URLSearchParams(window.location.search).has("token") ? "reset" : "login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  function changeMode(next: Mode) { setMode(next); setFormError(""); setNotice(""); setPassword(""); setConfirmPassword(""); }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (mode === "register" && password !== confirmPassword) { setFormError("Mật khẩu xác nhận không khớp."); return; } setBusy(true); setFormError(""); setNotice("");
    try {
      if (!api) throw new Error("API chưa được cấu hình. Vui lòng thiết lập VITE_API_URL trước khi đăng nhập.");
      const response = await fetch(`${api}/v1/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(mode === "login" ? { identity: email.trim(), password } : { email: email.trim(), username: username.trim(), password })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Không thể xác thực tài khoản.");
      if (!data.accessToken) throw new Error("API không trả về access token hợp lệ.");
      if (remember) { localStorage.setItem("devhub_access_token", data.accessToken); sessionStorage.removeItem("devhub_access_token"); }
      else { sessionStorage.setItem("devhub_access_token", data.accessToken); localStorage.removeItem("devhub_access_token"); }
      onSuccess(data.accessToken);
    } catch (err) { setFormError(err instanceof Error ? err.message : "Đã xảy ra lỗi."); }
    finally { setBusy(false); }
  }
  const previewMode = mode === "forgot" || mode === "reset" || mode === "verify";
  const title = ({ login: "Đăng nhập tài khoản", register: "Tạo tài khoản", forgot: "Khôi phục mật khẩu", reset: "Đặt mật khẩu mới", verify: "Xác minh email" } as Record<Mode, string>)[mode];
  const subtitle = ({ login: "Truy cập không gian làm việc DevHub", register: "Đăng ký tài khoản DevHub mới", forgot: "Nhận hướng dẫn khôi phục quyền truy cập", reset: "Tạo mật khẩu mới cho tài khoản", verify: "Xác nhận địa chỉ email của bạn" } as Record<Mode, string>)[mode];
  return <div className="auth-viewport"><main className="auth-phone">
    <div className="auth-status"><span>DEVHUB</span><span className="status-indicators">● ● ●</span></div>
    <button className="auth-back" type="button" onClick={() => changeMode(mode === "reset" || mode === "verify" || mode === "forgot" ? "login" : "login")} aria-label="Quay lại"><ArrowLeft size={20}/></button>
    <section className="auth-content">
      <div className="auth-logo">{mode === "verify" ? <ShieldCheck size={28}/> : mode === "forgot" ? <Mail size={27}/> : "Z"}</div>
      <div className="auth-heading"><h1>{title}</h1><p>{subtitle}</p></div>
      {(formError || apiError) && <div className="error-box auth-error" role="alert">{formError || apiError}</div>}
      {notice && <div className="auth-notice" role="status">{notice}</div>}
      {mode === "login" || mode === "register" ? <form onSubmit={submit} className="mobile-auth-form">
        <label>Email / Gmail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@gmail.com" autoComplete="email" required/></label>
        {mode === "register" && <label>Tên người dùng<input value={username} onChange={e=>setUsername(e.target.value)} placeholder="username" autoComplete="username" minLength={3} maxLength={32} required/></label>}
        <label>Mật khẩu<span className="password-wrap"><input type={visible?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Nhập mật khẩu" autoComplete={mode==="login"?"current-password":"new-password"} minLength={mode==="register"?12:1} required/><button type="button" className="password-toggle" onClick={()=>setVisible(v=>!v)} aria-label={visible?"Ẩn mật khẩu":"Hiện mật khẩu"}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
        {mode === "register" && <label>Xác nhận mật khẩu<input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Nhập lại mật khẩu" autoComplete="new-password" minLength={12} required/></label>}
        {mode === "login" && <div className="auth-options"><label className="remember"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/>Ghi nhớ</label><button type="button" className="auth-link" onClick={()=>changeMode("forgot")}>Quên mật khẩu?</button></div>}
        <button className="auth-submit" disabled={busy||loading||(mode==="register"&&password!==confirmPassword)}>{busy?"ĐANG XỬ LÝ…":mode==="login"?"ĐĂNG NHẬP":"TẠO TÀI KHOẢN"}</button>
      </form> : null}
      {mode === "forgot" && <form className="mobile-auth-form" onSubmit={e=>{e.preventDefault();setNotice("Chế độ xem trước: API gửi email khôi phục chưa được tích hợp. Không có email nào được gửi.");}}>
        <label>Địa chỉ email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@gmail.com" autoComplete="email" required/></label>
        <p className="auth-help">Nếu tài khoản tồn tại, hệ thống sẽ gửi hướng dẫn đặt lại mật khẩu đến email đã đăng ký.</p>
        <button className="auth-submit">GỬI HƯỚNG DẪN <Mail size={15}/></button>
        <button type="button" className="auth-link preview-link" onClick={()=>changeMode("reset")}>Xem trước màn hình đặt mật khẩu mới</button>
      </form>}
      {mode === "reset" && <form className="mobile-auth-form" onSubmit={e=>{e.preventDefault();setNotice("Chế độ xem trước: chưa có API xác thực token và cập nhật mật khẩu. Mật khẩu chưa được thay đổi.");}}>
        <label>Mã khôi phục<input value={new URLSearchParams(window.location.search).get("token") || ""} readOnly placeholder="Token từ liên kết email"/></label>
        <label>Mật khẩu mới<span className="password-wrap"><input type={visible?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} minLength={12} autoComplete="new-password" placeholder="Tối thiểu 12 ký tự" required/><button type="button" className="password-toggle" onClick={()=>setVisible(v=>!v)} aria-label="Hiện hoặc ẩn mật khẩu">{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
        <label>Xác nhận mật khẩu<input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} minLength={12} autoComplete="new-password" placeholder="Nhập lại mật khẩu" required/></label>
        <button className="auth-submit" disabled={password !== confirmPassword || password.length < 12}>CẬP NHẬT MẬT KHẨU</button>
        <p className="auth-help">Liên kết khôi phục cần token hợp lệ và thời hạn sử dụng do backend xác nhận.</p>
      </form>}
      {mode === "verify" && <div className="mobile-auth-form">
        <div className="verify-mark"><Mail size={24}/></div><p className="auth-help">Một email xác minh sẽ được gửi đến <b>{email || "địa chỉ email đã đăng ký"}</b>. Mở liên kết trong email để xác nhận tài khoản.</p>
        <button type="button" className="auth-submit" onClick={()=>setNotice("Chế độ xem trước: chức năng gửi lại email xác minh chưa được kết nối.")}>GỬI LẠI EMAIL</button>
        <button type="button" className="auth-link preview-link" onClick={()=>changeMode("register")}>Quay lại đăng ký</button>
      </div>}
      {mode === "login" && <>
        <div className="auth-divider"><span>Hoặc tiếp tục với</span></div>
        <div className="oauth-stack"><button type="button" className="oauth-btn" disabled title="Google OAuth chưa được cấu hình"><Globe size={19}/>Tiếp tục với Google <small>Chưa kết nối</small></button><button type="button" className="oauth-btn" disabled title="GitHub OAuth chưa được cấu hình"><Code2 size={19}/>Tiếp tục với GitHub <small>Chưa kết nối</small></button></div>
      </>}
      <p className="auth-switch">{mode==="login"?"Chưa có tài khoản?":mode==="register"?"Đã có tài khoản?":"Quay lại đăng nhập"} <button type="button" onClick={()=>changeMode(mode==="login"?"register":"login")}>{mode==="login"?"Đăng ký":"Đăng nhập"}</button></p>
      {mode === "register" && <button type="button" className="auth-link preview-link" onClick={()=>changeMode("verify")}>Xem trước màn hình xác minh email</button>}
      {previewMode && <div className="preview-disclaimer">UI PREVIEW · CHƯA KẾT NỐI BACKEND</div>}
      <div className="auth-footnote">BẢO MẬT TÀI KHOẢN · ZSKBOT DEVHUB</div>
    </section><div className="home-indicator"><span/></div>
  </main></div>;
}
