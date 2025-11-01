"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import bcrypt from "bcryptjs";
import { firebasedb } from "@/lib/firebaseConfig";
import { collection, query, where, getDocs } from "firebase/firestore";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const alertStyled = (message: string, success: boolean) => {
    if (typeof window === "undefined") return;
    const bg = success ? "bg-sky-600" : "bg-red-500";
    const container = document.createElement("div");
    container.className = "fixed inset-0 flex items-center justify-center z-50";
    container.innerHTML = `
      <div class="${bg} text-white rounded-lg p-6 shadow-lg w-80 text-center">
        <p class="font-medium mb-3">${message}</p>
        <button id="okBtn" class="mt-2 bg-white/20 px-4 py-2 rounded">OK</button>
      </div>
    `;
    document.body.appendChild(container);
    container
      .querySelector("#okBtn")
      ?.addEventListener("click", () => container.remove());
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    if (id === "email") setEmail(value);
    if (id === "password") setPassword(value);
  };

  const handleLogin = async () => {
    if (!email || !password) {
      alertStyled("กรุณากรอกอีเมลและรหัสผ่าน", false);
      return;
    }
    setLoading(true);
    try {
      const q = query(
        collection(firebasedb, "user"),
        where("email", "==", email)
      );
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        alertStyled("ไม่พบบัญชีนี้ในระบบ", false);
        return;
      }
      const userDoc = querySnapshot.docs[0];
      const userData = userDoc.data();
      const storedHash = userData.password as string;
      const isMatch = await bcrypt.compare(password, storedHash);
      if (!isMatch) {
        alertStyled("รหัสผ่านไม่ถูกต้อง", false);
        return;
      }
      if (typeof window !== "undefined") {
        localStorage.setItem("userId", userDoc.id);
      }
      alertStyled("เข้าสู่ระบบสำเร็จ!", true);
      router.push("/dashboard");
    } catch (err) {
      console.error("Login error:", err);
      alertStyled("เกิดข้อผิดพลาดในการเข้าสู่ระบบ", false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-slate-800 p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-sky-600 mb-1">
          เข้าสู่ระบบ
        </h1>
        <p className="text-sm text-slate-600 mb-4">ยินดีต้อนรับกลับมา!</p>

        <div className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm text-slate-600">
              อีเมล
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              placeholder="กรุณากรอกอีเมล"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm text-slate-600">
              รหัสผ่าน
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={handleInputChange}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 pr-12"
                placeholder="กรุณากรอกรหัสผ่าน"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPassword ? "ซ่อน" : "แสดง"}
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleLogin}
              className="flex-1 rounded-lg bg-sky-600 py-2 text-white font-medium"
            >
              Login
            </button>
            <button
              onClick={() => {
                setEmail("");
                setPassword("");
              }}
              className="flex-1 rounded-lg border border-slate-200 py-2"
            >
              Reset
            </button>
          </div>

          <div className="text-sm text-slate-500 text-center">
            ยังไม่มีบัญชี?{" "}
            <a href="/register" className="text-sky-600">
              สมัครสมาชิก
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
