import { useState } from 'react'
import { useSearchParams, Link } from 'react-router'
import { trpc } from '@/providers/trpc'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Store,
  Instagram,
  Phone,
  MapPin,
  Search,
  ArrowRight,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

const STATUS_OPTIONS = [
  { value: "all", label: "جميع الحالات" },
  { value: "active", label: "نشط" },
  { value: "pending", label: "معلق" },
  { value: "inactive", label: "غير نشط" },
]

export default function Stores() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get("search") || "")
  const [page, setPage] = useState(1)
  const [category, setCategory] = useState(searchParams.get("category") || "all")
  const [area, setArea] = useState(searchParams.get("area") || "all")
  const [status, setStatus] = useState("all")
  const [source] = useState("all")
  const [sortBy, setSortBy] = useState<"name" | "followers_count" | "scraped_at" | "area">("scraped_at")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")

  const { data, isLoading } = trpc.store.list.useQuery({
    page,
    limit: 25,
    search: search || undefined,
    category: category !== "all" ? category : undefined,
    area: area !== "all" ? area : undefined,
    status: status !== "all" ? status : undefined,
    source: source !== "all" ? source : undefined,
    sortBy,
    sortOrder,
  })

  const updateSearch = (value: string) => {
    setSearch(value)
    setPage(1)
    const params = new URLSearchParams(searchParams)
    if (value) params.set("search", value)
    else params.delete("search")
    setSearchParams(params)
  }

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/">
              <Button variant="ghost" size="sm">
                <ArrowRight className="h-4 w-4 ml-1" />
                الرئيسية
              </Button>
            </Link>
            <h1 className="text-xl font-bold text-slate-900">قائمة المتاجر</h1>
          </div>
          <div className="text-sm text-slate-500">
            {data?.total ? `${data.total.toLocaleString()} متجر` : "..."}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="بحث بالاسم، Instagram، العنوان..."
                  value={search}
                  onChange={(e) => updateSearch(e.target.value)}
                  className="pr-10"
                />
              </div>

              <Select value={area} onValueChange={setArea}>
                <SelectTrigger>
                  <SelectValue placeholder="المنطقة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المناطق</SelectItem>
                  <SelectItem value="السالمية">السالمية</SelectItem>
                  <SelectItem value="حولي">حولي</SelectItem>
                  <SelectItem value="الشويخ">الشويخ</SelectItem>
                  <SelectItem value="الفروانية">الفروانية</SelectItem>
                  <SelectItem value="شرق">شرق</SelectItem>
                  <SelectItem value="الجهراء">الجهراء</SelectItem>
                  <SelectItem value="الفحيحيل">الفحيحيل</SelectItem>
                  <SelectItem value="العقيلة">العقيلة</SelectItem>
                  <SelectItem value="المنقف">المنقف</SelectItem>
                  <SelectItem value="مشرف">مشرف</SelectItem>
                  <SelectItem value="الجابرية">الجابرية</SelectItem>
                  <SelectItem value="الرقعي">الرقعي</SelectItem>
                  <SelectItem value="الأفنيوز">الأفنيوز</SelectItem>
                </SelectContent>
              </Select>

              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="الفئة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الفئات</SelectItem>
                  <SelectItem value="clothing">ملابس</SelectItem>
                  <SelectItem value="abayas">عبايات</SelectItem>
                  <SelectItem value="perfumes">عطور</SelectItem>
                  <SelectItem value="shoes">أحذية</SelectItem>
                  <SelectItem value="accessories">إكسسوارات</SelectItem>
                  <SelectItem value="furniture">أثاث</SelectItem>
                  <SelectItem value="restaurants">مطاعم</SelectItem>
                  <SelectItem value="sweets">حلويات</SelectItem>
                  <SelectItem value="electronics">إلكترونيات</SelectItem>
                  <SelectItem value="cosmetics">مكياج</SelectItem>
                  <SelectItem value="bags">حقائب</SelectItem>
                  <SelectItem value="watches">ساعات</SelectItem>
                  <SelectItem value="jewelry">مجوهرات</SelectItem>
                  <SelectItem value="ecommerce">تجارة إلكترونية</SelectItem>
                  <SelectItem value="other">أخرى</SelectItem>
                </SelectContent>
              </Select>

              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="الحالة" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-3">
                <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="الترتيب" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scraped_at">تاريخ الإضافة</SelectItem>
                    <SelectItem value="name">الاسم</SelectItem>
                    <SelectItem value="followers_count">المتابعين</SelectItem>
                    <SelectItem value="area">المنطقة</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                >
                  {sortOrder === "asc" ? "تصاعدي" : "تنازلي"}
                </Button>
              </div>

              <div className="text-sm text-slate-500">
                الصفحة {data?.page ?? 1} من {data?.totalPages ?? 1}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stores Grid */}
        {isLoading ? (
          <div className="text-center py-20 text-slate-400">
            <div className="animate-spin h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
            جاري التحميل...
          </div>
        ) : data?.data?.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.data.map((store: any) => (
              <StoreCard key={store.id} store={store} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <Store className="h-16 w-16 mx-auto text-slate-200 mb-4" />
            <h3 className="text-lg font-semibold text-slate-500 mb-2">لا توجد نتائج</h3>
            <p className="text-sm text-slate-400">جرب تغيير معايير البحث</p>
          </div>
        )}

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronRight className="h-4 w-4" />
              السابق
            </Button>
            <span className="text-sm text-slate-600 px-4">
              صفحة {page} من {data.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= data.totalPages}
              onClick={() => setPage(page + 1)}
            >
              التالي
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function StoreCard({ store }: { store: any }) {
  return (
    <Card className="group hover:shadow-lg transition-all overflow-hidden">
      <CardContent className="p-0">
        {/* Header with gradient */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-4">
          <div className="flex items-start justify-between">
            <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-white font-bold text-lg">
              {store.name?.[0] || "?"}
            </div>
            {store.instagramUsername && (
              <a
                href={`https://instagram.com/${store.instagramUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-white/10 hover:bg-pink-500/50 transition-colors"
              >
                <Instagram className="h-4 w-4 text-white" />
              </a>
            )}
          </div>
          <h3 className="text-white font-bold mt-3 truncate">{store.name}</h3>
          {store.instagramUsername && (
            <p className="text-pink-200 text-sm">@{store.instagramUsername}</p>
          )}
        </div>

        {/* Body */}
        <div className="p-4 space-y-2.5">
          {/* Category & Area */}
          <div className="flex items-center gap-2 flex-wrap">
            {store.category && (
              <span className="bg-blue-50 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-full">
                {store.category}
              </span>
            )}
            {store.area && (
              <span className="bg-green-50 text-green-700 text-xs font-medium px-2.5 py-1 rounded-full flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {store.area}
              </span>
            )}
          </div>

          {/* Bio */}
          {store.bio && (
            <p className="text-sm text-slate-500 line-clamp-2">{store.bio}</p>
          )}

          {/* Stats */}
          <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
            {store.followersCount ? (
              <span className="flex items-center gap-1">
                <Instagram className="h-3.5 w-3.5 text-pink-500" />
                {formatNumber(store.followersCount)} متابع
              </span>
            ) : null}
            {store.postsCount ? (
              <span>📷 {store.postsCount} منشور</span>
            ) : null}
          </div>

          {/* Contact */}
          <div className="flex items-center gap-2 pt-1">
            {store.phone && (
              <a
                href={`tel:${store.phone}`}
                className="flex items-center gap-1 text-sm text-green-600 hover:text-green-700"
              >
                <Phone className="h-3.5 w-3.5" />
                <span dir="ltr">{store.phone}</span>
              </a>
            )}
            {store.website && (
              <a
                href={store.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:text-blue-600"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t">
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              store.status === 'active' ? 'bg-green-100 text-green-700' :
              store.status === 'pending' ? 'bg-amber-100 text-amber-700' :
              'bg-slate-100 text-slate-600'
            }`}>
              {store.status === 'active' ? 'نشط' :
               store.status === 'pending' ? 'معلق' :
               store.status === 'inactive' ? 'غير نشط' : store.status}
            </span>
            <span className="text-xs text-slate-400">
              {store.source === 'google_maps' ? 'Google Maps' :
               store.source === 'instagram_api' ? 'Instagram' :
               store.source === 'website_crawl' ? 'Website' : store.source}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M"
  if (num >= 1000) return (num / 1000).toFixed(1) + "K"
  return num.toString()
}
