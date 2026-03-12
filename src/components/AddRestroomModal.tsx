import React, { useState } from 'react';
import { X, MapPin, Gift } from 'lucide-react';
import { User } from '../types';

interface AddRestroomModalProps {
  isOpen: boolean;
  onClose: () => void;
  lat: number;
  lng: number;
  onAdd: () => void;
  user: User | null;
  onLogin: () => void;
}

export default function AddRestroomModal({ isOpen, onClose, lat, lng, onAdd, user, onLogin }: AddRestroomModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [isAccessible, setIsAccessible] = useState(false);
  const [hasBabyStation, setHasBabyStation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  if (!user) {
    return (
      <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden p-6 text-center">
          <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Gift className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">로그인이 필요합니다</h2>
          <p className="text-gray-600 mb-6">새로운 화장실을 제보하고 <span className="font-bold text-blue-600">10 포인트</span>를 받아보세요!</p>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors">취소</button>
            <button 
              onClick={() => { onClose(); onLogin(); }} 
              className="flex-1 py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              로그인하기
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/restrooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lat,
          lng,
          name,
          description,
          is_free: isFree,
          is_accessible: isAccessible,
          has_baby_station: hasBabyStation,
        }),
      });

      if (response.ok) {
        onAdd();
        onClose();
        setName('');
        setDescription('');
        setIsFree(true);
        setIsAccessible(false);
        setHasBabyStation(false);
        alert('화장실 제보가 완료되었습니다! 10 포인트가 지급되었습니다.');
      } else {
        alert('화장실 등록에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error adding restroom:', error);
      alert('오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">새 화장실 제보하기</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-4 bg-blue-50 border-b border-blue-100 flex items-start gap-3 text-sm text-blue-800">
          <MapPin className="w-5 h-5 shrink-0 mt-0.5 text-blue-600" />
          <p>
            선택한 위치: <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-blue-200">{lat.toFixed(5)}, {lng.toFixed(5)}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-4 overflow-y-auto flex-1 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">화장실 이름 (필수)</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow"
              placeholder="예: 강남역 11번 출구 공중화장실"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">상세 설명 (선택)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow resize-none h-24"
              placeholder="찾아가는 길, 비밀번호 여부 등 유용한 정보를 적어주세요."
            />
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
              <input
                type="checkbox"
                checked={isFree}
                onChange={(e) => setIsFree(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
              />
              <div>
                <div className="font-medium text-gray-900">무료 개방</div>
                <div className="text-sm text-gray-500">누구나 무료로 이용 가능합니다.</div>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
              <input
                type="checkbox"
                checked={isAccessible}
                onChange={(e) => setIsAccessible(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
              />
              <div>
                <div className="font-medium text-gray-900">장애인 화장실</div>
                <div className="text-sm text-gray-500">휠체어 접근이 가능합니다.</div>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
              <input
                type="checkbox"
                checked={hasBabyStation}
                onChange={(e) => setHasBabyStation(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
              />
              <div>
                <div className="font-medium text-gray-900">기저귀 교환대</div>
                <div className="text-sm text-gray-500">유아용 기저귀 교환대가 있습니다.</div>
              </div>
            </label>
          </div>

          <div className="pt-4 mt-4 border-t border-gray-100">
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold text-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? '등록 중...' : '제보하고 10P 받기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
