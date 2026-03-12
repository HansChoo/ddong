import React, { useState, useEffect } from 'react';
import { X, Star, MapPin, Accessibility, Baby, CheckCircle2, AlertCircle, MessageSquare, User as UserIcon } from 'lucide-react';
import { Restroom, Review, User } from '../types';

interface RestroomDetailsModalProps {
  restroom: Restroom | null;
  onClose: () => void;
  onReviewAdded: () => void;
  user: User | null;
  onLogin: () => void;
}

export default function RestroomDetailsModal({ restroom, onClose, onReviewAdded, user, onLogin }: RestroomDetailsModalProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  
  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (restroom) {
      fetchReviews();
    }
  }, [restroom]);

  const fetchReviews = async () => {
    if (!restroom) return;
    setIsLoadingReviews(true);
    try {
      const res = await fetch(`/api/restrooms/${restroom.id}/reviews`);
      if (res.ok) {
        const data = await res.json();
        setReviews(data);
      }
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
    } finally {
      setIsLoadingReviews(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restroom || !user) return;
    
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/restrooms/${restroom.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment }),
      });

      if (res.ok) {
        setComment('');
        setRating(5);
        fetchReviews();
        onReviewAdded();
        alert('리뷰가 등록되었습니다! 2 포인트가 지급되었습니다.');
      } else {
        alert('리뷰 등록에 실패했습니다.');
      }
    } catch (error) {
      console.error('Failed to submit review:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!restroom) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="relative bg-blue-600 p-6 text-white shrink-0">
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <h2 className="text-2xl font-bold mb-2 pr-8">{restroom.name}</h2>
          
          <div className="flex items-center gap-4 text-blue-100 text-sm mb-2">
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              <span className="font-bold text-white">{restroom.avg_rating.toFixed(1)}</span>
              <span>({restroom.review_count}개 리뷰)</span>
            </div>
            <div className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              <span>{restroom.lat.toFixed(4)}, {restroom.lng.toFixed(4)}</span>
            </div>
          </div>
          
          <div className="text-xs text-blue-200 flex items-center gap-1 mt-2">
            <UserIcon className="w-3 h-3" />
            {restroom.reporter_name ? `제보자: ${restroom.reporter_name}` : '기본 등록 정보'}
          </div>
        </div>

        <div className="overflow-y-auto flex-1 p-6">
          {/* Features */}
          <div className="flex flex-wrap gap-2 mb-6">
            {restroom.is_free ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-100 text-green-800 text-sm font-medium">
                <CheckCircle2 className="w-4 h-4" /> 무료 개방
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-100 text-orange-800 text-sm font-medium">
                <AlertCircle className="w-4 h-4" /> 유료/비밀번호 필요
              </span>
            )}
            
            {restroom.is_accessible && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-100 text-blue-800 text-sm font-medium">
                <Accessibility className="w-4 h-4" /> 장애인 화장실
              </span>
            )}
            
            {restroom.has_baby_station && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-100 text-purple-800 text-sm font-medium">
                <Baby className="w-4 h-4" /> 기저귀 교환대
              </span>
            )}
          </div>

          {/* Description */}
          {restroom.description && (
            <div className="mb-8 bg-gray-50 p-4 rounded-xl border border-gray-100 text-gray-700 leading-relaxed">
              {restroom.description}
            </div>
          )}

          <hr className="border-gray-100 mb-8" />

          {/* Reviews Section */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-600" />
              이용자 리뷰
            </h3>

            {/* Add Review Form */}
            {user ? (
              <form onSubmit={handleSubmitReview} className="mb-8 bg-gray-50 p-4 rounded-xl border border-gray-200">
                <div className="mb-3">
                  <label className="block text-sm font-medium text-gray-700 mb-2">별점</label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 focus:outline-none transition-transform hover:scale-110"
                      >
                        <Star className={`w-8 h-8 ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="mb-3">
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="화장실 상태는 어땠나요? (청결도, 휴지 유무 등)"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none h-20 text-sm"
                    required
                  />
                </div>
                
                <button
                  type="submit"
                  disabled={isSubmitting || !comment.trim()}
                  className="w-full bg-gray-900 text-white py-2.5 rounded-lg font-medium hover:bg-black transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? '등록 중...' : '리뷰 남기고 2P 받기'}
                </button>
              </form>
            ) : (
              <div className="mb-8 bg-gray-50 p-6 rounded-xl border border-gray-200 text-center">
                <p className="text-gray-600 mb-4">리뷰를 남기고 포인트를 받으려면 로그인이 필요합니다.</p>
                <button 
                  onClick={onLogin} 
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  로그인하기
                </button>
              </div>
            )}

            {/* Review List */}
            <div className="space-y-4">
              {isLoadingReviews ? (
                <div className="text-center py-4 text-gray-500">리뷰를 불러오는 중...</div>
              ) : reviews.length === 0 ? (
                <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  아직 리뷰가 없습니다.<br/>첫 번째 리뷰를 남겨주세요!
                </div>
              ) : (
                reviews.map((review) => (
                  <div key={review.id} className="border-b border-gray-100 pb-4 last:border-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star 
                              key={star} 
                              className={`w-3.5 h-3.5 ${star <= review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} 
                            />
                          ))}
                        </div>
                        <span className="text-sm font-medium text-gray-900">{review.user_name}</span>
                      </div>
                      <span className="text-xs text-gray-400">
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-gray-700 text-sm whitespace-pre-wrap mt-1">{review.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
