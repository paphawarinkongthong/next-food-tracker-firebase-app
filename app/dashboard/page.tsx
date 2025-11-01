"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";

interface User {
  user_id: string;
  fullname: string | null;
  email: string;
  gender: string | null;
  user_image_url: string | null;
}

interface Food {
  id: string;
  foodname: string | null;
  meal: string | null;
  fooddate_at: string | null;
  food_image_url: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [showProfile, setShowProfile] = useState(false);

  // Load user and their food data
  useEffect(() => {
    const user_id = localStorage.getItem("user_id");
    if (!user_id) {
      router.push("/login");
      return;
    }

    const fetchData = async () => {
      try {
        const { data: userData } = await supabase
          .from("user_tb")
          .select("user_id, fullname, email, gender, user_image_url")
          .eq("user_id", user_id)
          .single();

        setUser(userData || null);

        const { data: foodData } = await supabase
          .from("food_tb")
          .select("id, foodname, meal, fooddate_at, food_image_url")
          .eq("user_id", user_id)
          .order("fooddate_at", { ascending: false });

        setFoods(foodData || []);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [router]);

  // Derived filtered list for search feature
  const filteredFoods = useMemo(() => {
    return foods.filter((f) =>
      f.foodname?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [foods, searchTerm]);

  // Delete food (with confirmation & image removal)
  const handleDelete = async (id: string) => {
    if (!confirm("คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลนี้?")) return;

    try {
      const foodItem = foods.find((f) => f.id === id);

      if (foodItem?.food_image_url) {
        const urlParts = foodItem.food_image_url.split("/");
        const fileName = urlParts[urlParts.length - 1];
        if (fileName) {
          await supabase.storage.from("food_bk").remove([fileName]);
        }
      }

      await supabase.from("food_tb").delete().eq("id", id);
      setFoods((prev) => prev.filter((f) => f.id !== id));
    } catch (error) {
      console.error("Error deleting food:", error);
      alert("เกิดข้อผิดพลาดในการลบข้อมูล");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user_id");
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-slate-700">
        <div>กำลังโหลดข้อมูล...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-6 text-slate-800">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-sky-600">แดชบอร์ด</h1>

        <div className="flex items-center gap-3">
          {user && (
            <button
              onClick={() => setShowProfile(true)}
              className="flex items-center gap-2"
            >
              <img
                src={
                  user.user_image_url ||
                  "https://placehold.co/60x60/DEEAF6/000000?text=U"
                }
                alt="Profile"
                className="w-10 h-10 rounded-full object-cover border"
              />
            </button>
          )}
        </div>
      </header>

      {/* Profile Modal */}
      {showProfile && user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-md">
            <img
              src={
                user.user_image_url ||
                "https://placehold.co/120x120/DEEAF6/000000?text=U"
              }
              alt="User"
              className="w-20 h-20 rounded-full mx-auto"
            />
            <h2 className="text-center text-lg font-medium text-sky-600 mt-3">
              {user.fullname || "ไม่ระบุ"}
            </h2>
            <p className="text-center text-sm text-slate-600">{user.email}</p>
            <p className="text-center text-sm text-slate-500 mt-1">
              เพศ: {user.gender || "ไม่ระบุ"}
            </p>

            <div className="mt-4 flex flex-col gap-2">
              <button
                onClick={() => router.push(`/profile/${user.user_id}`)}
                className="w-full rounded-md bg-sky-600 py-2 text-white"
              >
                แก้ไขโปรไฟล์
              </button>
              <button
                onClick={handleLogout}
                className="w-full rounded-md border border-slate-200 py-2 text-slate-700"
              >
                ออกจากระบบ
              </button>
              <button
                onClick={() => setShowProfile(false)}
                className="w-full rounded-md bg-slate-50 py-2 text-slate-700"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search + Add controls */}
      <div className="mt-6 flex flex-col md:flex-row items-center gap-4">
        <input
          type="text"
          placeholder="ค้นหาชื่ออาหาร..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full md:w-64 rounded-lg border border-slate-200 px-4 py-2"
        />
        <Link href={`/addfood/${user?.user_id}`} className="ml-auto">
          <button className="rounded-lg bg-sky-600 px-4 py-2 text-white">
            เพิ่มอาหาร
          </button>
        </Link>
      </div>

      {/* Food list */}
      <div className="mt-6 space-y-4">
        {filteredFoods.length > 0 ? (
          filteredFoods.map((food) => (
            <div
              key={food.id}
              className="flex items-center justify-between gap-4 rounded-lg border border-slate-100 p-3 shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-center gap-4">
                <img
                  src={
                    food.food_image_url ||
                    "https://placehold.co/80x80/DEEAF6/000000?text=No+Image"
                  }
                  alt={food.foodname || "food"}
                  className="w-20 h-20 object-cover rounded-md border"
                />
                <div>
                  <h3 className="text-sky-700 font-medium">
                    {food.foodname || "ไม่ระบุชื่อ"}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {food.meal || "ไม่ระบุ"} |{" "}
                    {food.fooddate_at
                      ? new Date(food.fooddate_at).toLocaleDateString("th-TH")
                      : "ไม่ระบุวันที่"}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/updatefood/${user?.user_id}/${food.id}`}>
                  <button className="rounded-md bg-sky-600/10 text-sky-700 px-3 py-1 text-sm border border-sky-100 hover:bg-sky-50">
                    แก้ไข
                  </button>
                </Link>
                <button
                  onClick={() => handleDelete(food.id)}
                  className="rounded-md bg-red-50 text-red-600 px-3 py-1 text-sm border border-red-100 hover:bg-red-100"
                >
                  ลบ
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center text-slate-500 mt-6">
            ไม่พบข้อมูลอาหาร
          </div>
        )}
      </div>
    </div>
  );
}
