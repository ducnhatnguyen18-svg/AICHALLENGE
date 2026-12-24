import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  GitFork,
  Heart,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useAppPreferences } from '../contexts/AppContext';
import {
  STUDIO_SEED_CREATIONS,
  seedGalleryCreationsToFirestore,
} from '../data/studioSeedCreations';
import {
  deleteGalleryCreation,
  listGalleryCreations,
  loadLikedCreationIds,
  saveLikedCreationIds,
  updateGalleryLikeCount,
  type GalleryCreation,
} from '../lib/studioGallery';
import { StudioPreviewSvg } from './StudioPreviewSvg';

interface StudioGalleryProps {
  onOpenPlayground: (remixOf?: GalleryCreation | null) => void;
  onRequestLogin: () => void;
  refreshSignal?: number;
}

export function StudioGallery({
  onOpenPlayground,
  onRequestLogin,
  refreshSignal = 0,
}: StudioGalleryProps) {
  const { user } = useAppPreferences();
  const [items, setItems] = useState<GalleryCreation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showingSamples, setShowingSamples] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedNotice, setSeedNotice] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => loadLikedCreationIds());
  const [busyLikeId, setBusyLikeId] = useState<string | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSeedNotice(null);
    try {
      const data = await listGalleryCreations(40);
      if (data.length === 0) {
        setItems([]);
        setShowingSamples(true);
      } else {
        setItems(data);
        setShowingSamples(false);
      }
    } catch {
      setItems([]);
      setShowingSamples(true);
      setError('Chưa kết nối được phòng trưng bày trực tuyến. Đang hiển thị bộ sưu tập mẫu để bạn khám phá và remix 3D.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery, refreshSignal]);

  const handleSeedSamples = async () => {
    if (!user) {
      onRequestLogin();
      return;
    }
    if (seeding) return;
    setSeeding(true);
    setError(null);
    setSeedNotice(null);
    try {
      const created = await seedGalleryCreationsToFirestore({
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
      });
      setItems(created.reverse());
      setShowingSamples(false);
      setSeedNotice('Đã thêm 12 tác phẩm mẫu vào phòng trưng bày.');
    } catch {
      setError('Không thể ghi dữ liệu mẫu lên máy chủ lúc này. Vui lòng kiểm tra quyền truy cập Firestore rồi thử lại.');
    } finally {
      setSeeding(false);
    }
  };

  const displayedItems = showingSamples ? STUDIO_SEED_CREATIONS : items;

  const titleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of displayedItems) {
      map.set(item.id, item.title);
    }
    return map;
  }, [displayedItems]);

  const handleToggleLike = async (item: GalleryCreation) => {
    if (item.id.startsWith('seed_')) {
      setSeedNotice('Đây là tác phẩm mẫu cục bộ. Hãy nhấn Remix để lưu phiên bản của bạn vào phòng trưng bày.');
      return;
    }
    if (!user) {
      onRequestLogin();
      return;
    }
    if (busyLikeId === item.id) return;

    const alreadyLiked = likedIds.has(item.id);
    const delta = alreadyLiked ? -1 : 1;
    const nextCount = Math.max(0, item.likeCount + delta);

    setBusyLikeId(item.id);
    setItems((prev) =>
      prev.map((entry) => (entry.id === item.id ? { ...entry, likeCount: nextCount } : entry)),
    );
    const nextLiked = new Set(likedIds);
    if (alreadyLiked) nextLiked.delete(item.id);
    else nextLiked.add(item.id);
    setLikedIds(nextLiked);

    try {
      await updateGalleryLikeCount(item.id, nextCount);
      saveLikedCreationIds(nextLiked);
    } catch {
      // Revert optimistic update if Firestore rule rejects
      setItems((prev) =>
        prev.map((entry) => (entry.id === item.id ? { ...entry, likeCount: item.likeCount } : entry)),
      );
      setLikedIds(likedIds);
    } finally {
      setBusyLikeId(null);
    }
  };

  const handleDelete = async (item: GalleryCreation) => {
    if (!user || user.uid !== item.authorUid || busyDeleteId === item.id) return;
    setBusyDeleteId(item.id);
    try {
      await deleteGalleryCreation(item.id);
      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
    } catch {
      setError('Không thể xóa tác phẩm này lúc này. Vui lòng thử lại.');
    } finally {
      setBusyDeleteId(null);
    }
  };

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#F8FAFC]">
      {/* Studio Editorial Header */}
      <div className="studio-ambient relative border-b border-slate-200">
        <div
          aria-hidden="true"
          className="drafting-grid-bg pointer-events-none absolute inset-0 opacity-50"
        />
        <div className="relative mx-auto flex w-full max-w-[1200px] flex-col justify-between gap-4 px-6 py-10 sm:flex-row sm:items-end lg:px-8">
          <div>
            <p className="text-xs font-medium text-slate-500">
              MathHelp · Không gian thực nghiệm &amp; trưng bày mở
            </p>
            <h1 className="mt-2 font-serif-display text-[clamp(1.85rem,3vw,2.6rem)] font-semibold tracking-tight text-slate-900">
              Studio Sáng Tạo
            </h1>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-slate-600">
              Nơi thử nghiệm tự do các bề mặt và đường cong toán học 3D. Không điểm số, không xếp hạng — chỉ lưu giữ, yêu thích và remix ý tưởng từ cộng đồng.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenPlayground(null)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Mở bàn sáng tạo</span>
          </button>
        </div>
      </div>

      {/* Gallery Body */}
      <div className="mx-auto w-full max-w-[1200px] px-6 py-8 lg:px-8 lg:py-10">
        {error && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadGallery()}
              className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-50"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        {seedNotice && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs text-teal-900">
            <span>{seedNotice}</span>
            <button
              type="button"
              onClick={() => setSeedNotice(null)}
              className="text-[11px] font-semibold text-teal-800 underline"
            >
              Đóng
            </button>
          </div>
        )}

        {!loading && showingSamples && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-slate-900">Bộ sưu tập mẫu (12 tác phẩm)</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Bạn có thể mở xem 3D và remix trực tiếp mọi tác phẩm mẫu bên dưới.
              </p>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedSamples()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60"
            >
              <span>
                {seeding
                  ? 'Đang thêm mẫu...'
                  : user
                    ? 'Đưa 12 mẫu vào phòng trưng bày'
                    : 'Đăng nhập để khởi tạo mẫu'}
              </span>
            </button>
          </div>
        )}

        {loading ? (
          <div
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            role="status"
            aria-label="Đang tải phòng trưng bày"
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="aspect-[16/10] w-full bg-slate-200/70" />
                <div className="space-y-2.5 p-4">
                  <div className="h-4 w-2/3 rounded bg-slate-200/80" />
                  <div className="h-3 w-1/3 rounded bg-slate-100" />
                  <div className="mt-3 flex justify-between pt-2">
                    <div className="h-7 w-16 rounded bg-slate-100" />
                    <div className="h-7 w-20 rounded bg-slate-100" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Chưa có tác phẩm nào trong phòng trưng bày
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
              Hãy mở bàn sáng tạo để tự thiết kế một mặt cong, đường cong tham số 3D hoặc lưu tác phẩm đầu tiên của bạn lên đây.
            </p>
            <button
              type="button"
              onClick={() => onOpenPlayground(null)}
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tạo tác phẩm đầu tiên</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayedItems.map((item) => {
              const isSeedItem = item.id.startsWith('seed_');
              const liked = !isSeedItem && likedIds.has(item.id);
              const isAuthor = Boolean(!isSeedItem && user && user.uid === item.authorUid);
              const remixSourceTitle = item.remixOfId ? titleById.get(item.remixOfId) : undefined;
              return (
                <article
                  key={item.id}
                  className="spotlight-card flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow duration-300 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPlayground(item)}
                    className="group relative aspect-[16/10] w-full overflow-hidden border-b border-slate-100 bg-[#EEF2F6] text-left"
                    title="Mở tác phẩm để xem 3D hoặc remix"
                  >
                    <StudioPreviewSvg
                      spec={item.labSpec}
                      className="transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </button>

                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="truncate font-display text-[15px] font-semibold text-slate-900">
                      {item.title}
                    </h2>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {item.authorName}
                    </p>
                    {item.remixOfId && (
                      <p className="mt-1 truncate text-[11px] text-teal-700">
                        Remix từ: {remixSourceTitle ?? 'tác phẩm cộng đồng'}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 mt-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyLikeId === item.id}
                          onClick={() => void handleToggleLike(item)}
                          title={
                            isSeedItem
                              ? 'Tác phẩm mẫu — remix để lưu bản của riêng bạn'
                              : user
                                ? liked
                                  ? 'Bỏ yêu thích'
                                  : 'Yêu thích tác phẩm'
                                : 'Đăng nhập để thả tim'
                          }
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors tabular-nums ${
                            liked
                              ? 'border-rose-200 bg-rose-50 text-rose-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-rose-600 text-rose-600' : ''}`} />
                          <span>{isSeedItem ? 'Mẫu' : item.likeCount}</span>
                        </button>

                        {isAuthor && (
                          <button
                            type="button"
                            disabled={busyDeleteId === item.id}
                            onClick={() => void handleDelete(item)}
                            title="Xóa tác phẩm của bạn"
                            aria-label={`Xóa ${item.title}`}
                            className="inline-flex items-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenPlayground(item)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                      >
                        <GitFork className="h-3.5 w-3.5" />
                        <span>Remix</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
