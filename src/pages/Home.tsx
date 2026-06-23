import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Store,
  Instagram,
  MapPin,
  Phone,
  TrendingUp,
  Database,
  ArrowRight,
  Search,
  Filter,
} from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white" dir="rtl">
      {/* Hero Section */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-2.5 rounded-xl">
              <Store className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">دليل متاجر الكويت</h1>
              <p className="text-sm text-slate-500">Kuwait Store Directory</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/stores">
              <Button variant="outline" className="gap-2">
                <Search className="h-4 w-4" />
                المتاجر
              </Button>
            </Link>
            <Link to="/dashboard">
              <Button className="gap-2 bg-blue-600 hover:bg-blue-700">
                <TrendingUp className="h-4 w-4" />
                لوحة التحكم
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Stats Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            icon={<Store className="h-5 w-5 text-blue-600" />}
            title="إجمالي المتاجر"
            value="قاعدة بيانات شاملة"
            description="متاجر من جميع مناطق الكويت"
          />
          <StatCard
            icon={<Instagram className="h-5 w-5 text-pink-600" />}
            title="حسابات Instagram"
            value="استخراج تلقائي"
            description="جمع البيانات من Instagram API"
          />
          <StatCard
            icon={<MapPin className="h-5 w-5 text-green-600" />}
            title="تغطية المناطق"
            value="جميع المحافظات"
            description="العاصمة، حولي، الفروانية، الأحمدي، الجهراء"
          />
          <StatCard
            icon={<Phone className="h-5 w-5 text-amber-600" />}
            title="بيانات التواصل"
            value="هاتف، بريد، واتساب"
            description="معلومات تواصل مفصلة"
          />
        </div>
      </section>

      {/* Pipeline Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-8 text-white">
          <div className="flex items-center gap-3 mb-6">
            <Database className="h-6 w-6 text-blue-400" />
            <h2 className="text-2xl font-bold">Pipeline جمع البيانات</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <PipelineStep
              number="01"
              title="Google Maps"
              description="جمع بيانات المتاجر من Google Maps باستخدام Playwright"
              features={["الموقع الجغرافي", "رقم الهاتف", "العنوان", "ساعات العمل"]}
            />
            <PipelineStep
              number="02"
              title="Website Crawling"
              description="استخراج روابط Instagram والبيانات من مواقع المتاجر"
              features={["رابط Instagram", "البريد الإلكتروني", "واتساب", "مواقع التواصل"]}
            />
            <PipelineStep
              number="03"
              title="Instagram API"
              description="جمع بيانات الملف الشخصي من Instagram بدون تسجيل دخول"
              features={["عدد المتابعين", "الوصف", "المنشورات", "تصنيف الأعمال"]}
            />
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/dashboard">
              <Button size="lg" className="gap-2 bg-blue-500 hover:bg-blue-600">
                ابدأ الاستخدام
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/stores">
              <Button size="lg" variant="outline" className="gap-2 border-slate-600 text-white hover:bg-slate-700">
                <Filter className="h-4 w-4" />
                استعراض المتاجر
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        <h2 className="text-xl font-bold text-slate-900 mb-6">الفئات الرئيسية</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/stores?category=${cat.slug}`}
              className="group bg-white rounded-xl border p-4 hover:shadow-lg transition-all text-center"
            >
              <div className="text-3xl mb-2 group-hover:scale-110 transition-transform">{cat.icon}</div>
              <div className="font-semibold text-slate-800 text-sm">{cat.nameAr}</div>
              <div className="text-xs text-slate-400">{cat.nameEn}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Areas Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <h2 className="text-xl font-bold text-slate-900 mb-6">المناطق الرئيسية</h2>
        <div className="flex flex-wrap gap-3">
          {AREAS.map((area) => (
            <Link
              key={area}
              to={`/stores?area=${area}`}
              className="bg-white rounded-full px-4 py-2 border text-sm font-medium text-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-all"
            >
              <MapPin className="h-3.5 w-3.5 inline-block ml-1" />
              {area}
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}

function StatCard({ icon, title, value, description }: {
  icon: React.ReactNode
  title: string
  value: string
  description: string
}) {
  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-slate-100">{icon}</div>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-lg font-bold text-slate-900">{value}</div>
        <div className="text-sm text-slate-500 mt-1">{description}</div>
      </CardContent>
    </Card>
  )
}

function PipelineStep({ number, title, description, features }: {
  number: string
  title: string
  description: string
  features: string[]
}) {
  return (
    <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700">
      <div className="text-blue-400 font-bold text-sm mb-2">Phase {number}</div>
      <h3 className="text-lg font-bold mb-2">{title}</h3>
      <p className="text-slate-400 text-sm mb-4">{description}</p>
      <ul className="space-y-1.5">
        {features.map((f, i) => (
          <li key={i} className="flex items-center gap-2 text-sm text-slate-300">
            <div className="h-1.5 w-1.5 rounded-full bg-blue-400" />
            {f}
          </li>
        ))}
      </ul>
    </div>
  )
}

const CATEGORIES = [
  { nameAr: "ملابس", nameEn: "Clothing", slug: "clothing", icon: "👗" },
  { nameAr: "عبايات", nameEn: "Abayas", slug: "abayas", icon: "🧕" },
  { nameAr: "عطور", nameEn: "Perfumes", slug: "perfumes", icon: "🌸" },
  { nameAr: "أحذية", nameEn: "Shoes", slug: "shoes", icon: "👠" },
  { nameAr: "إكسسوارات", nameEn: "Accessories", slug: "accessories", icon: "💍" },
  { nameAr: "أثاث", nameEn: "Furniture", slug: "furniture", icon: "🛋️" },
  { nameAr: "مطاعم", nameEn: "Restaurants", slug: "restaurants", icon: "🍽️" },
  { nameAr: "حلويات", nameEn: "Sweets", slug: "sweets", icon: "🧁" },
  { nameAr: "إلكترونيات", nameEn: "Electronics", slug: "electronics", icon: "📱" },
  { nameAr: "مكياج", nameEn: "Cosmetics", slug: "cosmetics", icon: "💄" },
  { nameAr: "حقائب", nameEn: "Bags", slug: "bags", icon: "👜" },
  { nameAr: "ساعات", nameEn: "Watches", slug: "watches", icon: "⌚" },
]

const AREAS = [
  "السالمية", "حولي", "الشويخ", "الفروانية", "شرق",
  "الجهراء", "الفحيحيل", "العقيلة", "المنقف", "مشرف",
  "الجابرية", "الرقعي", "الأفنيوز", "الخالدية",
]
