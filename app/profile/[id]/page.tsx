"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { firebasedb } from "@/lib/firebaseConfig";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { supabase } from "@/lib/supabaseClient";

interface UserData {
  fullname?: string | null;
  email?: string | null;
  password?: string | null;
  gender?: string | null;
  user_image_url?: string | null;
  create_at?: string;
  update_at?: string;
}

export default function ProfilePage() {
  const params = useParams() as Record<string, string>;
  const router = useRouter();

  const [userId, setUserId] = useState<string>("");
  const [fullname, setFullname] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [gender, setGender] = useState<string>("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [oldImagePath, setOldImagePath] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const getFilePathFromUrl = (url: string): string | null => {
    try {
      const parts = url.split("/user_bk/");
      if (parts.length === 2) return parts[1];
      return null;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    const loadUserData = async (): Promise<void> => {
      setLoading(true);
      try {
        const uidFromParams = params.user_id || params.id || null;
        const uid =
          (typeof window !== "undefined" && !uidFromParams
            ? localStorage.getItem("userId")
            : uidFromParams) || "";
        if (!uid) {
          router.replace("/login");
          return;
        }
        setUserId(uid);
        const docRef = doc(firebasedb, "user", uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          alert("ไม่พบข้อมูลผู้ใช้");
          router.replace("/login");
          return;
        }
        const data = docSnap.data() as UserData;
        setFullname(data.fullname || "");
        setEmail(data.email || "");
        setGender(data.gender || "");
        setImagePreview(data.user_image_url || null);
        if (data.user_image_url)
          setOldImagePath(getFilePathFromUrl(data.user_image_url));
      } catch (error) {
        console.error("Error loading user data:", error);
        alert("เกิดข้อผิดพลาดในการโหลดข้อมูล");
      } finally {
        setLoading(false);
      }
    };
    loadUserData();
  }, [params, router]);

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { id, value } = event.target;
    if (id === "fullname") setFullname(value);
    if (id === "email") setEmail(value);
    if (id === "password") setPassword(value);
    if (id === "gender") setGender(value);
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteImage = async (): Promise<void> => {
    if (!window.confirm("คุณต้องการลบรูปโปรไฟล์ใช่หรือไม่?")) return;
    try {
      if (oldImagePath) {
        const { error } = await supabase.storage
          .from("user_bk")
          .remove([oldImagePath]);
        if (error) console.warn("Error deleting from Supabase:", error);
      }
      const docRef = doc(firebasedb, "user", userId);
      await updateDoc(docRef, { user_image_url: null });
      setImagePreview(null);
      setImageFile(null);
      setOldImagePath(null);
      alert("ลบรูปโปรไฟล์สำเร็จ");
    } catch (error) {
      console.error("Error deleting image:", error);
      alert("ไม่สามารถลบรูปได้");
    }
  };

  const handleReset = async (): Promise<void> => {
    if (!window.confirm("คุณต้องการรีเซ็ตข้อมูลกลับไปเป็นค่าเดิมใช่หรือไม่?"))
      return;
    try {
      setLoading(true);
      const docRef = doc(firebasedb, "user", userId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as UserData;
        setFullname(data.fullname || "");
        setEmail(data.email || "");
        setGender(data.gender || "");
        setImagePreview(data.user_image_url || null);
        setPassword("");
        setImageFile(null);
        if (data.user_image_url)
          setOldImagePath(getFilePathFromUrl(data.user_image_url));
      }
    } catch (error) {
      console.error("Error resetting:", error);
      alert("เกิดข้อผิดพลาดในการรีเซ็ตข้อมูล");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (): Promise<void> => {
    try {
      setSaving(true);
      let imageUrl: string | null = imagePreview;
      if (imageFile) {
        if (oldImagePath) {
          const { error: deleteError } = await supabase.storage
            .from("user_bk")
            .remove([oldImagePath]);
          if (deleteError)
            console.warn("Cannot delete old image:", deleteError);
        }
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${userId}-${Date.now()}.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from("user_bk")
          .upload(fileName, imageFile, { cacheControl: "3600", upsert: false });
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage
          .from("user_bk")
          .getPublicUrl(fileName);
        imageUrl = urlData.publicUrl;
      }
      const updateData: Record<string, unknown> = {
        fullname,
        email,
        gender,
        user_image_url: imageUrl,
        update_at: new Date().toISOString(),
      };
      if (password) updateData.password = password;
      const docRef = doc(firebasedb, "user", userId);
      await updateDoc(docRef, updateData);
      alert("บันทึกข้อมูลสำเร็จ");
      router.push(`/dashboard`);
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("เกิดข้อผิดพลาดในการบันทึกข้อมูล: " + (error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-slate-700">
        กำลังโหลดข้อมูล...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white p-6 text-slate-800">
      <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-sky-600 mb-2">
          แก้ไขข้อมูลส่วนตัว
        </h1>
        <p className="text-sm text-slate-600 mb-4">ปรับปรุงข้อมูลบัญชีของคุณ</p>

        <div className="space-y-4">
          <div className="flex flex-col items-center">
            <div className="mb-3 h-28 w-28 overflow-hidden rounded-full border bg-slate-50">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Profile Preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-400">
                  ไม่มีรูป
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <label className="rounded-md border border-slate-200 px-4 py-2 cursor-pointer text-sm">
                เลือกรูป
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
              {imagePreview && (
                <button
                  onClick={handleDeleteImage}
                  className="rounded-md border border-red-200 px-4 py-2 text-sm"
                >
                  ลบรูป
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="fullname" className="block text-sm text-slate-600">
              ชื่อ-นามสกุล
            </label>
            <input
              id="fullname"
              value={fullname}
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
              value={email}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm text-slate-600">
              รหัสผ่าน (เว้นว่างหากไม่เปลี่ยน)
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className="flex-1 rounded-lg bg-sky-600 py-2 text-white"
            >
              บันทึก
            </button>
            <button
              onClick={handleReset}
              className="flex-1 rounded-lg border border-slate-200 py-2"
            >
              รีเซ็ต
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
