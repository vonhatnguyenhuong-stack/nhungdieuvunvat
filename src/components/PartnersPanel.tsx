import React, { useState } from 'react';
import {
  Users,
  Edit3,
  Check,
  X,
  Upload,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { PartnerProfile, SiteTitles } from '../types';
import { validatePartnerProfile, isAllowedRasterImageFile } from '../utils/logic';
import { DEFAULT_SITE_TITLES, formatCountText, formatTemplate } from '../utils/titles';
import { compressImageFileToDataUrl } from '../utils/image';
import { EditableTitle } from './EditableTitle';

interface PartnersPanelProps {
  partners: PartnerProfile[];
  isAdminLoggedIn: boolean;
  isCloudAdmin?: boolean;
  onUpdatePartner: (
    id: string,
    updates: Partial<Omit<PartnerProfile, 'id'>>
  ) => void;
  titles?: SiteTitles;
  isEditMode?: boolean;
  onUpdateTitle?: <K extends keyof SiteTitles>(key: K, value: SiteTitles[K]) => void;
}

const PARTNER_CARD_ACCENTS = [
  { cardBg: 'bg-[#FFFDF9]', ringBg: 'bg-[#E6F7E4]', badgeBg: 'bg-[#DDF1FA]' },
  { cardBg: 'bg-[#FFFDF9]', ringBg: 'bg-[#E8F5FC]', badgeBg: 'bg-[#E6F7E4]' },
  { cardBg: 'bg-[#FFFDF9]', ringBg: 'bg-[#FFF3CC]', badgeBg: 'bg-[#FFE8F3]' },
];

export const PartnersPanel: React.FC<PartnersPanelProps> = ({
  partners,
  isAdminLoggedIn,
  isCloudAdmin = false,
  onUpdatePartner,
  titles = DEFAULT_SITE_TITLES,
  isEditMode = false,
  onUpdateTitle,
}) => {
  const canEditTitles = Boolean(isAdminLoggedIn && isEditMode && onUpdateTitle);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftAvatar, setDraftAvatar] = useState('');
  const [draftFacebook, setDraftFacebook] = useState('');
  const [draftDiscord, setDraftDiscord] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [guestLinkNotice, setGuestLinkNotice] = useState<string | null>(null);

  const startEditing = (partner: PartnerProfile) => {
    setEditingId(partner.id);
    setDraftName(partner.name || '');
    setDraftAvatar(partner.avatarUrl || '');
    setDraftFacebook(partner.facebookUrl || '');
    setDraftDiscord(partner.discordUrl || '');
    setFeedback(null);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isAllowedRasterImageFile(file)) {
      setFeedback({ type: 'error', text: 'Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP, GIF; không hỗ trợ SVG).' });
      return;
    }
    try {
      const optimized = await compressImageFileToDataUrl(file, {
        maxDimension: 600,
        quality: 0.85,
        maxDataUrlLength: 380_000,
      });
      setDraftAvatar(optimized);
      setFeedback(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xử lý ảnh avatar, vui lòng thử ảnh khác.',
      });
    }
  };

  const handleSave = (e: React.FormEvent, partnerId: string) => {
    e.preventDefault();
    const isThirdPartner = partnerId === 'partner-3' || partners[2]?.id === partnerId;
    const nextDiscord = isThirdPartner ? '' : draftDiscord.trim();
    const check = validatePartnerProfile(
      draftName,
      draftAvatar,
      draftFacebook,
      nextDiscord
    );
    if (!check.valid) {
      setFeedback({ type: 'error', text: check.error || 'Thông tin chưa hợp lệ.' });
      return;
    }
    onUpdatePartner(partnerId, {
      name: draftName.trim(),
      avatarUrl: draftAvatar.trim(),
      facebookUrl: draftFacebook.trim(),
      discordUrl: nextDiscord,
    });
    setEditingId(null);
    setFeedback({
      type: 'success',
      text: isCloudAdmin
        ? 'Đã lưu thông tin Partner & gửi lên Firebase Cloud!'
        : 'Đã lưu trên máy (chế độ 527 — cần Đăng nhập Admin Firebase để đồng bộ Cloud)!',
    });
    setTimeout(() => setFeedback(null), 2800);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header Banner */}
      <div className="p-4 rounded-[24px] bg-[#FFFDF9]/95 lineless-card flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#4EA46B] shrink-0" />
            <EditableTitle
              as="h2"
              value={titles.panelPartnersTitle}
              onSave={(val) => onUpdateTitle?.('panelPartnersTitle', val)}
              isEditable={canEditTitles}
              editLabel="tiêu đề Partners"
              className="font-display text-xl sm:text-2xl font-extrabold text-[#5C3A2E]"
            />
          </div>
          <EditableTitle
            as="p"
            value={titles.panelPartnersSubtitle}
            onSave={(val) => onUpdateTitle?.('panelPartnersSubtitle', val)}
            isEditable={canEditTitles}
            editLabel="mô tả Partners"
            className="text-xs font-handwriting text-[#7A4B3A] mt-0.5"
          />
        </div>

        <div className="flex items-center gap-1 self-start sm:self-auto shrink-0">
          <EditableTitle
            as="span"
            value={titles.partnersCountTemplate}
            onSave={(val) => onUpdateTitle?.('partnersCountTemplate', val)}
            isEditable={canEditTitles}
            editLabel="nhãn số lượng Partner"
            renderDisplay={(val) => formatCountText(val, partners.length)}
            className="text-xs font-body font-bold text-[#7A4B3A]"
          />
        </div>
      </div>

      {/* Feedback & Guest Notice */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-body font-bold flex items-center gap-2 lineless-card ${
            feedback.type === 'success'
              ? 'bg-[#D7F7E9] text-[#2B6E53]'
              : 'bg-[#FFE0EB] text-[#B02F57]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {guestLinkNotice && (
        <div className="p-3 rounded-2xl bg-[#FFF3CC] text-[#5C3A2E] text-xs font-handwriting font-semibold text-center lineless-card">
          {guestLinkNotice}
        </div>
      )}

      {/* 3 Harmonious Lineless Partner Profile Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {partners.map((partner, idx) => {
          const palette = PARTNER_CARD_ACCENTS[idx % PARTNER_CARD_ACCENTS.length];
          const isEditingThis = isAdminLoggedIn && editingId === partner.id;
          const supportsDiscord = idx !== 2 && partner.id !== 'partner-3';
          const hasFb = Boolean(partner.facebookUrl && partner.facebookUrl.trim());
          const hasDc = supportsDiscord && Boolean(partner.discordUrl && partner.discordUrl.trim());

          return (
            <article
              key={partner.id}
              data-testid={`partner-card-${partner.id}`}
              className={`rounded-[26px] p-5 sm:p-6 ${palette.cardBg}/95 lineless-card flex flex-col justify-between gap-4 min-w-0 relative`}
            >
              {isAdminLoggedIn && !isEditingThis && (
                <button
                  type="button"
                  onClick={() => startEditing(partner)}
                  aria-label={`Chỉnh sửa ${partner.name}`}
                  className="absolute top-3.5 right-3.5 min-h-[44px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 rounded-xl bg-[#FFE885] hover:bg-[#ffdf59] text-[#5C3A2E] text-[11px] font-display font-bold flex items-center gap-1 cursor-pointer lineless-btn active:scale-95"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Sửa</span>
                </button>
              )}

              {isEditingThis ? (
                <form
                  onSubmit={(e) => handleSave(e, partner.id)}
                  className="space-y-3 text-left"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-display font-extrabold text-[#5C3A2E]">
                      Sửa thông tin #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Hủy sửa Partner"
                      className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-1.5 rounded-xl bg-[#E8F5FC] hover:bg-[#FFE885] cursor-pointer flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Preview Circular Avatar */}
                  <div className="flex justify-center">
                    <div
                      className={`w-20 h-20 rounded-full overflow-hidden ${palette.ringBg} flex items-center justify-center shadow-[0_6px_16px_rgba(92,58,46,0.12)]`}
                    >
                      {draftAvatar ? (
                        <img
                          src={draftAvatar}
                          alt={draftName || partner.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Users className="w-8 h-8 text-[#63A86E]" />
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-body font-bold text-[#5C3A2E] mb-1">
                      1. Tên Partner *
                    </label>
                    <input
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      placeholder="Nhập tên Partner..."
                      required
                      className="w-full px-3 py-2 rounded-2xl bg-[#F2FAFF] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-body font-bold text-[#5C3A2E] mb-1">
                      2. Ảnh Avatar (Tải tệp ảnh lên)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        title="Tải ảnh avatar từ máy"
                        className="px-3 py-2 rounded-2xl bg-[#E6F7E4] hover:bg-[#D1F0CE] text-[#5C3A2E] text-[11px] font-display font-bold flex items-center gap-1.5 cursor-pointer shrink-0 lineless-btn"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{draftAvatar ? 'Thay ảnh avatar' : 'Chọn tệp ảnh từ máy'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                      </label>
                      {draftAvatar && (
                        <button
                          type="button"
                          onClick={() => setDraftAvatar('')}
                          className="text-[10px] font-display font-bold text-[#C93638] hover:underline cursor-pointer"
                        >
                          Xóa ảnh hiện tại
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-body font-bold text-[#5C3A2E] mb-1">
                      3. Link Facebook
                    </label>
                    <input
                      type="url"
                      value={draftFacebook}
                      onChange={(e) => setDraftFacebook(e.target.value)}
                      placeholder="https://facebook.com/..."
                      className="w-full px-3 py-2 rounded-2xl bg-[#F2FAFF] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                    />
                  </div>

                  {supportsDiscord && (
                    <div>
                      <label className="block text-[11px] font-body font-bold text-[#5C3A2E] mb-1">
                        4. Link Discord
                      </label>
                      <input
                        type="url"
                        value={draftDiscord}
                        onChange={(e) => setDraftDiscord(e.target.value)}
                        placeholder="https://discord.gg/... hoặc https://discord.com/users/..."
                        className="w-full px-3 py-2 rounded-2xl bg-[#F2FAFF] text-xs font-body text-[#5C3A2E] outline-none focus:ring-2 focus:ring-[#8ECAE6]"
                      />
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-2xl bg-[#E8F5FC] text-xs font-display font-bold text-[#5C3A2E] cursor-pointer lineless-btn"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-2xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-xs font-display font-bold text-[#5C3A2E] flex items-center gap-1 cursor-pointer lineless-btn"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Lưu</span>
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {/* 1. Circular Avatar & 2. Name */}
                  <div className="flex flex-col items-center text-center space-y-3 pt-2">
                    <div
                      className={`w-24 h-24 rounded-full overflow-hidden ${palette.ringBg} flex items-center justify-center shadow-[0_8px_20px_rgba(92,58,46,0.12)]`}
                    >
                      {partner.avatarUrl ? (
                        <img
                          src={partner.avatarUrl}
                          alt={partner.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <svg
                          viewBox="0 0 64 64"
                          className="w-12 h-12"
                          aria-hidden="true"
                        >
                          <circle cx="32" cy="26" r="11" fill="#9FD39B" />
                          <path
                            d="M14 54 C14 42, 22 38, 32 38 C42 38, 50 42, 50 54 Z"
                            fill="#B8E3B4"
                          />
                          <circle cx="28" cy="25" r="1.6" fill="#5C3A2E" />
                          <circle cx="36" cy="25" r="1.6" fill="#5C3A2E" />
                          <path
                            d="M29.5 28.5 Q32 30.8 34.5 28.5"
                            stroke="#5C3A2E"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            fill="none"
                          />
                        </svg>
                      )}
                    </div>

                    <h3
                      className="font-display font-extrabold text-lg text-[#5C3A2E] leading-snug max-w-full break-words"
                      style={{ wordWrap: 'break-word', overflowWrap: 'anywhere' }}
                    >
                      {partner.name}
                    </h3>
                  </div>

                  {/* 3. Facebook & 4. Discord Buttons */}
                  <div className="flex items-center justify-center gap-3 pt-2">
                    {hasFb ? (
                      <a
                        href={partner.facebookUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Facebook của ${partner.name}`}
                        title={`Mở Facebook của ${partner.name}`}
                        className="w-11 h-11 rounded-full bg-[#CFE4FF] hover:bg-[#B2D3FF] text-[#5C3A2E] flex items-center justify-center transition-transform hover:scale-110 lineless-btn"
                      >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                          <path d="M13.5 22v-8.5h2.8l.4-3.3h-3.2V8.1c0-.9.3-1.6 1.6-1.6h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.3h2.8V22h3.4z" />
                        </svg>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (isAdminLoggedIn) {
                            startEditing(partner);
                          } else {
                            setGuestLinkNotice(
                              formatTemplate(titles.partnersMissingFbTemplate, {
                                name: partner.name,
                              })
                            );
                            setTimeout(() => setGuestLinkNotice(null), 2400);
                          }
                        }}
                        aria-label={`Facebook của ${partner.name} (chưa gắn link)`}
                        title={`${partner.name} chưa gắn link Facebook`}
                        className="w-11 h-11 rounded-full bg-[#CFE4FF]/60 opacity-50 hover:opacity-80 text-[#5C3A2E] flex items-center justify-center transition-opacity lineless-btn cursor-pointer"
                      >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                          <path d="M13.5 22v-8.5h2.8l.4-3.3h-3.2V8.1c0-.9.3-1.6 1.6-1.6h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.3h2.8V22h3.4z" />
                        </svg>
                      </button>
                    )}

                    {supportsDiscord &&
                      (hasDc ? (
                        <a
                          href={partner.discordUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Discord của ${partner.name}`}
                          title={`Mở Discord của ${partner.name}`}
                          className="w-11 h-11 rounded-full bg-[#E5D4FF] hover:bg-[#D5B3FF] text-[#5C3A2E] flex items-center justify-center transition-transform hover:scale-110 lineless-btn"
                        >
                          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                            <path d="M20.3 4.4A19.7 19.7 0 0 0 15.4 3l-.6 1.2a18.3 18.3 0 0 0-5.6 0L8.6 3a19.7 19.7 0 0 0-4.9 1.4C.6 9.1-.2 13.7.2 18.2a19.8 19.8 0 0 0 6 3l.8-1.3a13 13 0 0 1-2-.9l.5-.4a14 14 0 0 0 13 0l.5.4a13 13 0 0 1-2 .9l.8 1.3a19.8 19.8 0 0 0 6-3c.5-5.2-.8-9.8-3.5-13.8zM8.5 15.1c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2zm7 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2z" />
                          </svg>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (isAdminLoggedIn) {
                              startEditing(partner);
                            } else {
                              setGuestLinkNotice(
                                formatTemplate(titles.partnersMissingDcTemplate, {
                                  name: partner.name,
                                })
                              );
                              setTimeout(() => setGuestLinkNotice(null), 2400);
                            }
                          }}
                          aria-label={`Discord của ${partner.name} (chưa gắn link)`}
                          title={`${partner.name} chưa gắn link Discord`}
                          className="w-11 h-11 rounded-full bg-[#E5D4FF]/60 opacity-50 hover:opacity-80 text-[#5C3A2E] flex items-center justify-center transition-opacity lineless-btn cursor-pointer"
                        >
                          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                            <path d="M20.3 4.4A19.7 19.7 0 0 0 15.4 3l-.6 1.2a18.3 18.3 0 0 0-5.6 0L8.6 3a19.7 19.7 0 0 0-4.9 1.4C.6 9.1-.2 13.7.2 18.2a19.8 19.8 0 0 0 6 3l.8-1.3a13 13 0 0 1-2-.9l.5-.4a14 14 0 0 0 13 0l.5.4a13 13 0 0 1-2 .9l.8 1.3a19.8 19.8 0 0 0 6-3c.5-5.2-.8-9.8-3.5-13.8zM8.5 15.1c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2zm7 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2z" />
                          </svg>
                        </button>
                      ))}
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
