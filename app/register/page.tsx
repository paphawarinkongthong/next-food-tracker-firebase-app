"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import bcrypt from "bcryptjs";
import { collection, addDoc, query, where, getDocs } from "firebase/firestore";
import { firebasedb } from "@/lib/firebaseConfig";
import { supabase } from "@/lib/supabaseClient";

export default function RegisterPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [gender, setGender] = useState("");
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | ArrayBuffer | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);
  if (!isMounted) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    if (id === "fullName") setFullName(value);
    if (id === "email") setEmail(value);
    if (id === "password") setPassword(value);
  };

  const handleGenderChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setGender(e.target.value);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const alertStyled = (
    message: string,
    success: boolean,
    callback?: () => void
  ) => {
    const bgColor = success ? "bg-sky-600" : "bg-red-500";
    const modal = document.createElement("div");
    modal.className =
      "fixed inset-0 flex items-center justify-center bg-black/40 z-50";
    modal.innerHTML = `
      <div class="${bgColor} text-white rounded-lg p-6 w-80 text-center">
        <p class="mb-4 font-medium">${message}</p>
        <button id="ok" class="bg-white/20 px-4 py-2 rounded">OK</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector("#ok")?.addEventListener("click", () => {
      modal.remove();
      if (callback) callback();
    });
  };

  const handleSubmit = async () => {
    if (!fullName || !email || !password || !gender) {
      alertStyled("กรุณากรอกข้อมูลให้ครบถ้วน", false);
      return;
    }
    setLoading(true);
    try {
      const q = query(
        collection(firebasedb, "user"),
        where("email", "==", email)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        alertStyled("อีเมลนี้ถูกใช้ไปแล้ว", false);
        setLoading(false);
        return;
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      let imageUrl = "";
      if (profileImage) {
        const fileName = `${Date.now()}_${profileImage.name}`;
        const { error: imageError } = await supabase.storage
          .from("user_bk")
          .upload(fileName, profileImage);
        if (imageError) throw imageError;
        const { data: publicUrl } = supabase.storage
          .from("user_bk")
          .getPublicUrl(fileName);
        imageUrl = publicUrl.publicUrl;
      }
      await addDoc(collection(firebasedb, "user"), {
        fullname: fullName,
        email,
        password: hashedPassword,
        gender,
        user_image_url: imageUrl,
        create_at: new Date(),
        update_at: new Date(),
      });
      alertStyled("บันทึกสำเร็จ!", true, () => {
        window.location.href = "/";
      });
    } catch (error: unknown) {
      let message = "เกิดข้อผิดพลาด";
      if (error instanceof Error) message = error.message;
      alertStyled(`ไม่สามารถบันทึกได้: ${message}`, false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-slate-800 p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-sky-600 mb-1">ลงทะเบียน</h1>
        <p className="text-sm text-slate-600 mb-4">
          กรุณากรอกข้อมูลเพื่อสร้างบัญชี
        </p>

        <div className="space-y-3">
          <div>
            <label htmlFor="fullName" className="block text-sm text-slate-600">
              ชื่อ-นามสกุล
            </label>
            <input
              id="fullName"
              value={fullName}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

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

          <div>
            <label className="block text-sm text-slate-600 mb-2">เพศ</label>
            <div className="flex gap-4">
              {["ชาย", "หญิง", "อื่นๆ"].map((g) => (
                <label key={g} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="gender"
                    value={g}
                    checked={gender === g}
                    onChange={handleGenderChange}
                  />
                  <span>{g}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-slate-600">
              รูปโปรไฟล์ (ไม่จำเป็น)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="mt-1 text-sm"
            />
            {previewImage && (
              <img
                src={String(previewImage)}
                alt="Preview"
                className="mt-2 w-28 h-28 object-cover rounded-md border"
              />
            )}
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleSubmit}
              className="flex-1 rounded-lg bg-sky-600 py-2 text-white"
            >
              สมัคร
            </button>
            <button
              onClick={() => {
                setFullName("");
                setEmail("");
                setPassword("");
                setGender("");
                setProfileImage(null);
                setPreviewImage(null);
              }}
              className="flex-1 rounded-lg border border-slate-200 py-2"
            >
              รีเซ็ต
            </button>
          </div>

          <div className="text-sm text-slate-500 text-center">
            มีบัญชีแล้ว?{" "}
            <Link href="/login" className="text-sky-600">
              เข้าสู่ระบบ
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
