import { Link } from 'react-router'
import { trpc } from '@/providers/trpc'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Store,
  Instagram,
  Phone,
  TrendingUp,
  MapPin,
  Activity,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'

export default function Dashboard() {
  const { data: stats, isLoading } = trpc.store.stats.useQuery()
  const { data: jobStats } = trpc.job.stats.useQuery()

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-2 rounded-xl">
              <Activity className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">لوحة التحكم</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/stores">
              <Button variant="outline" size="sm" className="gap-1">
                <Store className="h-4 w-4" />
                المتاجر
              </Button>
            </Link>
            <Link to="/">
              <Button variant="ghost" size="sm">الرئيسية</Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <DashboardCard
            icon={<Store className="h-5 w-5 text-blue-600" />}
            title="إجمالي المتاجر"
            value={stats?.totalStores ?? 0}
            isLoading={isLoading}
            color="blue"
          />
          <DashboardCard
            icon={<Instagram className="h-5 w-5 text-pink-600" />}
            title="بروفايلات Instagram"
            value={stats?.withInstagram ?? 0}
            isLoading={isLoading}
            color="pink"
          />
          <DashboardCard
            icon={<Phone className="h-5 w-5 text-green-600" />}
            title="أرقام الهاتف"
            value={stats?.withPhone ?? 0}
            isLoading={isLoading}
            color="green"
          />
          <DashboardCard
            icon={<TrendingUp className="h-5 w-5 text-amber-600" />}
            title="المتاجر النشطة"
            value={stats?.activeStores ?? 0}
            isLoading={isLoading}
            color="amber"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* By Category */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5 text-slate-500" />
                التوزيع حسب الفئة
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-slate-400">جاري التحميل...</div>
              ) : stats?.byCategory?.length ? (
                <div className="space-y-3">
                  {stats.byCategory.slice(0, 15).map((cat: any) => (
                    <div key={cat.category} className="flex items-center gap-3">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-slate-700">
                            {cat.category || "غير مصنف"}
                          </span>
                          <span className="text-sm text-slate-500">{cat.count}</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, (cat.count / (stats.byCategory[0]?.count || 1)) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="لا توجد بيانات فئات" />
              )}
            </CardContent>
          </Card>

          {/* By Area */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5 text-slate-500" />
                حسب المنطقة
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-slate-400">جاري التحميل...</div>
              ) : stats?.byArea?.length ? (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {stats.byArea.map((area: any) => (
                    <div
                      key={area.area}
                      className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      <span className="text-sm font-medium text-slate-700">
                        {area.area || "غير محدد"}
                      </span>
                      <span className="text-sm font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                        {area.count}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="لا توجد بيانات مناطق" />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Stores */}
        <Card className="mt-6">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-slate-500" />
              آخر المتاجر المضافة
            </CardTitle>
            <Link to="/stores">
              <Button variant="ghost" size="sm" className="gap-1">
                عرض الكل
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-slate-400">جاري التحميل...</div>
            ) : stats?.recentStores?.length ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {stats.recentStores.map((store: any) => (
                  <Link
                    key={store.id}
                    to={`/stores/${store.id}`}
                    className="group block p-4 rounded-xl border hover:shadow-md transition-all bg-white"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                        {store.name?.[0] || "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                          {store.name}
                        </h3>
                        {store.instagramUsername && (
                          <p className="text-sm text-pink-600">@{store.instagramUsername}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-500">
                          {store.category && (
                            <span className="bg-slate-100 px-2 py-0.5 rounded-full">{store.category}</span>
                          )}
                          {store.area && (
                            <span className="bg-slate-100 px-2 py-0.5 rounded-full">{store.area}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState message="لا توجد متاجر بعد" />
            )}
          </CardContent>
        </Card>

        {/* Jobs Section */}
        <Card className="mt-6">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-slate-500" />
              مهام Scraping
            </CardTitle>
            <Link to="/jobs">
              <Button variant="ghost" size="sm" className="gap-1">
                عرض الكل
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <JobStatCard label="إجمالي المهام" value={jobStats?.totalJobs ?? 0} />
              <JobStatCard label="قيد التشغيل" value={jobStats?.runningJobs ?? 0} color="text-green-600" />
              <JobStatCard label="مكتملة" value={jobStats?.completedJobs ?? 0} color="text-blue-600" />
              <JobStatCard label="فاشلة" value={jobStats?.failedJobs ?? 0} color="text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function DashboardCard({ icon, title, value, isLoading, color }: {
  icon: React.ReactNode
  title: string
  value: number
  isLoading: boolean
  color: string
}) {
  const colorMap: Record<string, string> = {
    blue: "from-blue-500 to-blue-600",
    pink: "from-pink-500 to-pink-600",
    green: "from-green-500 to-green-600",
    amber: "from-amber-500 to-amber-600",
  }

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500 mb-1">{title}</p>
            <div className={`text-3xl font-bold text-${color}-600`}>
              {isLoading ? "..." : value.toLocaleString()}
            </div>
          </div>
          <div className={`p-3 rounded-xl bg-gradient-to-br ${colorMap[color]} shadow-lg`}>
            <div className="text-white">{icon}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function JobStatCard({ label, value, color = "text-slate-700" }: {
  label: string
  value: number
  color?: string
}) {
  return (
    <div className="text-center p-4 rounded-xl bg-slate-50">
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      <div className="text-sm text-slate-500 mt-1">{label}</div>
    </div>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-12 text-slate-400">
      <Store className="h-12 w-12 mx-auto mb-3 opacity-30" />
      <p>{message}</p>
    </div>
  )
}
