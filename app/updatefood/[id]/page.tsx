"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { firebasedb } from "@/lib/firebaseConfig";
import { supabase } from "@/lib/supabaseClient";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";

interface FoodData {
  id: string;
  foodname: string;
  meal: string;
  fooddate_at: string;
  food_image_url: string | null;
}

export default function UpdateFoodPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.user_id as string;
  const foodId = params.id as string;

  const [foodName, setFoodName] = useState("");
  const [mealType, setMealType] = useState("");
  const [foodDate, setFoodDate] = useState("");
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchFoodData = async () => {
      try {
        const docRef = doc(firebasedb, "food", foodId);
        const snapshot = await getDoc(docRef);
        if (snapshot.exists()) {
          const data = snapshot.data() as FoodData;
          setFoodName(data.foodname || "");
          setMealType(data.meal || "");
          setFoodDate(data.fooddate_at || "");
          setCurrentImageUrl(data.food_image_url || null);
          setPreviewImage(data.food_image_url || null);
        } else {
          setError("ไม่พบข้อมูลอาหารนี้");
        }
      } catch (err) {
        console.error("Error fetching food data:", err);
        setError("ไม่สามารถโหลดข้อมูลได้");
      } finally {
        setLoading(false);
      }
    };
    if (foodId) fetchFoodData();
  }, [foodId]);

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
    setPreviewImage(currentImageUrl);
    setImageFile(null);
    setError(null);
  };

  const handleUpdate = async (event: React.FormEvent) => {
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

    setSaving(true);

    try {
      let food_image_url = currentImageUrl;

      if (imageFile) {
        if (currentImageUrl) {
          const filePath = currentImageUrl.split("/").slice(-1)[0];
          if (filePath)
            await supabase.storage.from("food_bk").remove([filePath]);
        }
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${userId}_${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from("food_bk")
          .upload(fileName, imageFile);
        if (uploadError) throw new Error("ไม่สามารถอัปโหลดรูปภาพได้");
        const { data: publicUrlData } = supabase.storage
          .from("food_bk")
          .getPublicUrl(fileName);
        food_image_url = publicUrlData.publicUrl;
      }

      const docRef = doc(firebasedb, "food", foodId);
      await updateDoc(docRef, {
        foodname: foodName,
        meal: mealType,
        fooddate_at: foodDate,
        food_image_url,
        update_at: serverTimestamp(),
      } as Record<string, unknown>);

      router.push(`/dashboard`);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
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
      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-sky-600 mb-1">แก้ไขอาหาร</h1>
        <p className="text-sm text-slate-600 mb-3">
          ปรับปรุงข้อมูลมื้ออาหารของคุณ
        </p>

        {error && <div className="mb-3 text-sm text-red-600">{error}</div>}

        <form className="space-y-3" onSubmit={handleUpdate}>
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
                alt="Preview"
                className="mt-2 w-36 h-36 object-cover rounded-md border"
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
              disabled={saving}
              className="flex-1 rounded-lg bg-sky-600 py-2 text-white"
            >
              อัปเดต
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
