"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { firebasedb } from "@/lib/firebaseConfig";
import { supabase } from "@/lib/supabaseClient";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export default function AddFoodPage() {
  const router = useRouter();
  const [foodName, setFoodName] = useState("");
  const [mealType, setMealType] = useState("");
  const [foodDate, setFoodDate] = useState("");
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { id, value } = event.target;
    if (id === "foodName") setFoodName(value);
    if (id === "mealType") setMealType(value);
    if (id === "foodDate") setFoodDate(value);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleReset = () => {
    setFoodName("");
    setMealType("");
    setFoodDate("");
    setPreviewImage(null);
    setImageFile(null);
    setError(null);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!foodName.trim()) {
      setError("กรุณากรอกชื่ออาหาร");
      return;
    }
    if (!mealType) {
      setError("กรุณาเลือกมื้ออาหาร");
      return;
    }
    if (!foodDate) {
      setError("กรุณาเลือกวันที่");
      return;
    }

    const user_id =
      localStorage.getItem("userId") || localStorage.getItem("user_id");
    if (!user_id) {
      setError("ไม่พบข้อมูลผู้ใช้ กรุณาเข้าสู่ระบบใหม่");
      router.push("/login");
      return;
    }

    setLoading(true);

    try {
      let food_image_url: string | null = null;

      if (imageFile) {
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${user_id}_${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from("food_bk")
          .upload(fileName, imageFile);
        if (uploadError) throw new Error("ไม่สามารถอัปโหลดรูปภาพได้");
        const { data: publicUrlData } = supabase.storage
          .from("food_bk")
          .getPublicUrl(fileName);
        food_image_url = publicUrlData.publicUrl;
      }

      // Insert to Firestore 'food' collection to preserve original behavior
      await addDoc(collection(firebasedb, "food"), {
        user_id,
        foodname: foodName,
        meal: mealType,
        fooddate_at: foodDate,
        food_image_url,
        create_at: serverTimestamp(),
        update_at: serverTimestamp(),
      });

      router.push(`/dashboard`);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-white text-slate-800 p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-sky-600 mb-1">เพิ่มอาหาร</h1>
        <p className="text-sm text-slate-600 mb-4">บันทึกมื้ออาหารของคุณ</p>

        {error && <div className="mb-3 text-sm text-red-600">{error}</div>}

        <form className="space-y-4" onSubmit={handleSave}>
          <div>
            <label htmlFor="foodName" className="block text-sm text-slate-600">
              ชื่ออาหาร
            </label>
            <input
              id="foodName"
              value={foodName}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="mealType" className="block text-sm text-slate-600">
              มื้ออาหาร
            </label>
            <select
              id="mealType"
              value={mealType}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            >
              <option value="">เลือกประเภทมื้ออาหาร</option>
              <option value="breakfast">อาหารเช้า</option>
              <option value="lunch">อาหารกลางวัน</option>
              <option value="dinner">อาหารเย็น</option>
              <option value="snack">ของว่าง</option>
            </select>
          </div>

          <div>
            <label htmlFor="foodImage" className="block text-sm text-slate-600">
              รูปภาพอาหาร
            </label>
            <input
              id="foodImage"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="mt-1 text-sm"
            />
            {previewImage && (
              <img
                src={previewImage}
                alt="Food Preview"
                className="mt-3 w-36 h-36 object-cover rounded-md border"
              />
            )}
          </div>

          <div>
            <label htmlFor="foodDate" className="block text-sm text-slate-600">
              วันที่
            </label>
            <input
              id="foodDate"
              type="date"
              value={foodDate}
              onChange={handleInputChange}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-sky-600 py-2 text-white"
            >
              บันทึก
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex-1 rounded-lg border border-slate-200 py-2"
            >
              รีเซ็ต
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
