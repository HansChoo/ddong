import React, { useState, useEffect } from 'react';
import Map from './components/Map';
import AddRestroomModal from './components/AddRestroomModal';
import RestroomDetailsModal from './components/RestroomDetailsModal';
import AdminDashboard from './components/AdminDashboard';
import { Restroom, User } from './types';
import { Navigation, Plus, Map as MapIcon, Info, LogOut, User as UserIcon, ShieldCheck } from 'lucide-react';

export default function App() {
  const [restrooms, setRestrooms] = useState<Restroom[]>([]);
  const [selectedRestroom, setSelectedRestroom] = useState<Restroom | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addLocation, setAddLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<'map' | 'admin'>('map');

  useEffect(() => {
    fetchRestrooms();
    handleLocateMe();
    fetchUser();
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        fetchUser();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const fetchUser = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Failed to fetch user:', error);
      setUser(null);
    }
  };

  const handleLogin = async () => {
    try {
      const res = await fetch('/api/auth/url');
      if (!res.ok) throw new Error('Failed to get auth URL');
      const { url } = await res.json();
      
      const authWindow = window.open(url, 'oauth_popup', 'width=600,height=700');
      if (!authWindow) {
        alert('팝업 차단을 해제해주세요.');
      }
    } catch (error) {
      console.error('OAuth error:', error);
      alert('로그인 준비 중 오류가 발생했습니다.');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const fetchRestrooms = async () => {
    try {
      const res = await fetch('/api/restrooms');
      if (res.ok) {
        const data = await res.json();
        setRestrooms(data);
      }
    } catch (error) {
      console.error('Failed to fetch restrooms:', error);
    }
  };

  const handleMapClick = (lat: number, lng: number) => {
    setAddLocation({ lat, lng });
    setIsAddModalOpen(true);
  };

  const handleLocateMe = () => {
    setIsLocating(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
          setIsLocating(false);
        },
        (error) => {
          console.error('Error getting location:', error);
          setIsLocating(false);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    } else {
      setIsLocating(false);
    }
  };

  return (
    <div className="h-screen w-full flex flex-col bg-gray-50 relative overflow-hidden">
      {/* Header */}
      <header className="bg-white shadow-sm z-10 px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 text-blue-600">
          <MapIcon className="w-6 h-6" />
          <h1 className="text-xl font-bold tracking-tight">급똥여지도</h1>
        </div>
        
        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-medium text-gray-900">{user.name}님</span>
                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                  {user.points} P
                </span>
              </div>
              {user.is_admin && (
                <button
                  onClick={() => setCurrentView('admin')}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                  title="관리자 페이지"
                >
                  <ShieldCheck className="w-5 h-5" />
                </button>
              )}
              <button 
                onClick={handleLogout}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
                title="로그아웃"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <button 
              onClick={handleLogin}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              <UserIcon className="w-4 h-4" />
              <span className="hidden sm:inline">로그인 / 회원가입</span>
              <span className="sm:hidden">로그인</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Map Area */}
      <main className="flex-1 relative z-0">
        <Map 
          restrooms={restrooms} 
          onRestroomSelect={setSelectedRestroom}
          onMapClick={handleMapClick}
          userLocation={userLocation}
        />

        {/* Floating Action Buttons */}
        <div className="absolute bottom-6 right-6 flex flex-col gap-3 z-[1000]">
          <button
            onClick={handleLocateMe}
            disabled={isLocating}
            className="bg-white text-gray-700 p-3 rounded-full shadow-lg hover:bg-gray-50 transition-colors border border-gray-100 disabled:opacity-70"
            title="내 위치 찾기"
          >
            <Navigation className={`w-6 h-6 ${isLocating ? 'animate-pulse text-blue-500' : ''}`} />
          </button>
          
          <button
            onClick={() => {
              if (userLocation) {
                setAddLocation({ lat: userLocation[0], lng: userLocation[1] });
                setIsAddModalOpen(true);
              } else {
                alert('현재 위치를 찾을 수 없습니다. 지도에서 원하는 위치를 클릭해주세요.');
              }
            }}
            className="bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
            title="현재 위치에 화장실 제보하기"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        {/* Info Toast */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full shadow-md border border-gray-100 text-sm text-gray-600 flex items-center gap-2 z-[1000] pointer-events-none">
          <Info className="w-4 h-4 text-blue-500" />
          지도를 클릭하여 화장실을 제보하세요 (+10P)
        </div>
      </main>

      {/* Modals and Overlays */}
      {currentView === 'admin' && (
        <AdminDashboard onClose={() => setCurrentView('map')} />
      )}

      {isAddModalOpen && addLocation && (
        <AddRestroomModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          lat={addLocation.lat}
          lng={addLocation.lng}
          onAdd={() => {
            fetchRestrooms();
            fetchUser(); // Update points
          }}
          user={user}
          onLogin={handleLogin}
        />
      )}

      {selectedRestroom && (
        <RestroomDetailsModal
          restroom={selectedRestroom}
          onClose={() => setSelectedRestroom(null)}
          onReviewAdded={() => {
            fetchRestrooms();
            fetchUser(); // Update points
          }}
          user={user}
          onLogin={handleLogin}
        />
      )}
    </div>
  );
}
