import React, { useState, useEffect } from 'react';
import { Users, MapPin, MessageSquare, ArrowLeft, ShieldCheck } from 'lucide-react';

interface AdminDashboardProps {
  onClose: () => void;
}

export default function AdminDashboard({ onClose }: AdminDashboardProps) {
  const [stats, setStats] = useState({ users: 0, restrooms: 0, reviews: 0 });
  const [users, setUsers] = useState<any[]>([]);
  const [restrooms, setRestrooms] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'users' | 'restrooms'>('users');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, usersRes, restroomsRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/users'),
        fetch('/api/admin/restrooms')
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
      if (restroomsRes.ok) setRestrooms(await restroomsRes.json());
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="absolute inset-0 bg-gray-50 z-[2000] flex items-center justify-center">
        <div className="text-gray-500 font-medium">관리자 데이터를 불러오는 중...</div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 bg-gray-50 z-[2000] flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white shadow-sm px-6 py-4 flex items-center gap-4 shrink-0">
        <button 
          onClick={onClose}
          className="p-2 -ml-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-gray-900">
          <ShieldCheck className="w-6 h-6 text-blue-600" />
          <h1 className="text-xl font-bold tracking-tight">관리자 대시보드</h1>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">총 가입자</p>
                <p className="text-2xl font-bold text-gray-900">{stats.users}명</p>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center shrink-0">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">등록된 화장실</p>
                <p className="text-2xl font-bold text-gray-900">{stats.restrooms}개</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center shrink-0">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">작성된 리뷰</p>
                <p className="text-2xl font-bold text-gray-900">{stats.reviews}개</p>
              </div>
            </div>
          </div>

          {/* Data Tables */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex border-b border-gray-100">
              <button
                onClick={() => setActiveTab('users')}
                className={`flex-1 py-4 text-sm font-medium transition-colors ${activeTab === 'users' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
              >
                사용자 목록
              </button>
              <button
                onClick={() => setActiveTab('restrooms')}
                className={`flex-1 py-4 text-sm font-medium transition-colors ${activeTab === 'restrooms' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
              >
                화장실 제보 목록
              </button>
            </div>

            <div className="p-0 overflow-x-auto">
              {activeTab === 'users' ? (
                <table className="w-full text-left text-sm text-gray-600">
                  <thead className="bg-gray-50 text-gray-700 text-xs uppercase font-semibold">
                    <tr>
                      <th className="px-6 py-4">ID</th>
                      <th className="px-6 py-4">이름</th>
                      <th className="px-6 py-4">이메일</th>
                      <th className="px-6 py-4">포인트</th>
                      <th className="px-6 py-4">권한</th>
                      <th className="px-6 py-4">가입일</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-mono text-gray-500">{u.id}</td>
                        <td className="px-6 py-4 font-medium text-gray-900">{u.name}</td>
                        <td className="px-6 py-4">{u.email}</td>
                        <td className="px-6 py-4 font-bold text-blue-600">{u.points} P</td>
                        <td className="px-6 py-4">
                          {u.is_admin ? (
                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-bold">관리자</span>
                          ) : (
                            <span className="text-gray-400">일반</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-gray-400">{new Date(u.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-sm text-gray-600">
                  <thead className="bg-gray-50 text-gray-700 text-xs uppercase font-semibold">
                    <tr>
                      <th className="px-6 py-4">ID</th>
                      <th className="px-6 py-4">화장실 이름</th>
                      <th className="px-6 py-4">제보자</th>
                      <th className="px-6 py-4">등록일</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {restrooms.map((r) => (
                      <tr key={r.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-mono text-gray-500">{r.id}</td>
                        <td className="px-6 py-4 font-medium text-gray-900">{r.name}</td>
                        <td className="px-6 py-4">{r.reporter_name || <span className="text-gray-400 italic">기본 등록</span>}</td>
                        <td className="px-6 py-4 text-gray-400">{new Date(r.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
