export interface CommentItem {
  id: string;
  author: string;
  content: string;
  createdAt: number;
}

export interface PlaylistItem {
  id: string;
  title: string;
  artist?: string;
  url: string;
  lyrics?: string;
  previewUrl?: string | null;
}

export interface Character {
  id: string;
  name: string;
  tags: string[];
  description?: string;
  adminNote?: string;
  imageUrl?: string;
  googleAiUrl?: string;
  storyUrl?: string;
  story: string;
  likes: number;
  comments: CommentItem[];
  playlist?: PlaylistItem[];
  createdAt: number;
}

export interface RoleplayScenario {
  id: string;
  title: string;
  prompt: string;
  mood?: string;
  createdAt: number;
}

export interface ConnectLinks {
  facebook: string;
  discord: string;
  forms: string;
  ngl: string;
}

export interface CustomPlaylist {
  id: string;
  title: string;
  songs: PlaylistItem[];
  createdAt: number;
}

export interface Artwork {
  id: string;
  characterName: string;
  artistName: string;
  imageDataUrl: string;
  note?: string;
  tags?: string[];
  deletePasscode?: string;
  status?: 'approved' | 'pending';
  createdAt: number;
}

export type PostcardStyle = 'classic' | 'botanical' | 'starlight';

export interface IdeaSubmission {
  id: string;
  title: string;
  content: string;
  author?: string;
  postcardStyle?: PostcardStyle;
  likes?: number;
  adminComments?: CommentItem[];
  createdAt: number;
}

export type CharacterNoteTopic = 'lore' | 'daily' | 'funfact';

export interface CharacterNote {
  id: string;
  characterId: string;
  characterName: string;
  topic?: CharacterNoteTopic;
  title: string;
  content: string;
  imageUrl?: string;
  createdAt: number;
  updatedAt?: number;
}

export interface PartnerProfile {
  id: string;
  name: string;
  avatarUrl?: string;
  facebookUrl?: string;
  discordUrl?: string;
}

export type ThemeMode = 'light' | 'dark';

export interface SiteTitles {
  // 1. Cover, Header, Welcome, Connect, Announcement, Mini Player, Grid & Footer
  coverBarTitle: string;
  coverButtonText: string;
  headerBrandTitle: string;
  headerVisitorPrefix: string;
  welcomeEyebrow: string;
  welcomeMainTitle: string;
  welcomeQuote: string;
  connectLabel: string;
  connectMissingNoticeTemplate: string;
  announcementLabel: string;
  announcementOldBtnText: string;
  announcementOldCountTemplate: string;
  musicPlayerLabel: string;
  musicEmptyTitle: string;
  musicDefaultArtist: string;
  musicArchiveBtnText: string;
  musicPlaylistBtnText: string;
  musicSpotifyBtnText: string;
  folderGridTitle: string;
  folderGridSubtitle: string;
  folderGridCountTemplate: string;
  openedBackBtnText: string;
  openedFishTankBtnText: string;
  footerText: string;

  // 2. 8 folders (grid card titles, subtitles & opened bar titles)
  folderCharactersTitle: string;
  folderCharactersSubtitle: string;
  folderCharactersHeader: string;
  folderRoleplayTitle: string;
  folderRoleplaySubtitle: string;
  folderRoleplayHeader: string;
  folderHoanoTitle: string;
  folderHoanoSubtitle: string;
  folderHoanoHeader: string;
  folderKhoanhTitle: string;
  folderKhoanhSubtitle: string;
  folderKhoanhHeader: string;
  folderIdeaTitle: string;
  folderIdeaSubtitle: string;
  folderIdeaHeader: string;
  folderNotesTitle: string;
  folderNotesSubtitle: string;
  folderNotesHeader: string;
  folderPartnersTitle: string;
  folderPartnersSubtitle: string;
  folderPartnersHeader: string;
  folderDuyettranhTitle: string;
  folderDuyettranhSubtitle: string;
  folderDuyettranhHeader: string;
  folderPlaylistHeader: string;

  // 3. Most Loved Leaderboard
  mostLovedTitle: string;
  mostLovedEmptyText: string;
  mostLovedExtraHeadingTemplate: string;
  mostLovedScrollHint: string;

  // 4. Characters List & Detail & Story Reader
  panelCharactersTitle: string;
  panelCharactersSubtitle: string;
  charAllTabTemplate: string;
  charFavTabTemplate: string;
  charAllTagsBtn: string;
  charSearchPlaceholder: string;
  charEmptyTitle: string;
  charEmptySubtitle: string;
  charSearchEmptyTitle: string;
  charSearchEmptySubtitle: string;
  charCardGgAiBtn: string;
  charCardGgAiMissing: string;
  charCardStoryBtn: string;
  charCardStoryMissing: string;
  charCardViewMoreDesktop: string;
  charCardViewMoreMobile: string;
  charDetailHeaderBadge: string;
  charDetailLikeBtn: string;
  charDetailLikedBtn: string;
  charDetailFavBtn: string;
  charDetailSavedFavBtn: string;
  charDetailStoryBtn: string;
  charDetailStoryMissing: string;
  charDetailGgAiBtn: string;
  charDetailGgAiMissing: string;
  charDetailPlaylistHeading: string;
  charDetailPlaySongBtn: string;
  charDetailCommentsHeadingTemplate: string;
  charDetailCommentAuthorPlaceholder: string;
  charDetailCommentContentPlaceholder: string;
  charDetailCommentsEmpty: string;
  storyReaderHeaderTitle: string;
  storyReaderNotebookLabel: string;
  storyReaderFullLinkBtn: string;
  storyReaderFooterBrand: string;
  storyReaderCloseBtn: string;

  // 5. Random Roleplay Panel & Modal
  panelRoleplayTitle: string;
  panelRoleplaySubtitle: string;
  panelRoleplayMachineTitle: string;
  roleplayMachineDesc: string;
  roleplayEmptyText: string;
  roleplayRollBothBtn: string;
  roleplayRollingText: string;
  roleplayCharCardLabel: string;
  roleplaySwapCharBtn: string;
  roleplayEmptyCharText: string;
  roleplayReadDossierBtn: string;
  roleplayScenarioCardLabel: string;
  roleplaySwapScenarioBtn: string;
  roleplayMoodPrefix: string;
  roleplayEmptyScenarioText: string;
  roleplayRerollBothBtn: string;
  rpModalTitle: string;
  rpModalSubtitle: string;
  rpModalEmptyText: string;
  rpModalResultBadge: string;
  rpModalWaitingTitle: string;
  rpModalRollBtn: string;
  rpModalRerollBtn: string;
  rpModalReadBtn: string;

  // 6. Hoa No, Kho Anh, Full Gallery & Review Art
  panelHoanoTitle: string;
  panelHoanoSubtitle: string;
  hoanoGoKhoAnhBtn: string;
  hoanoArtistLabel: string;
  hoanoArtistPlaceholder: string;
  hoanoCharLabel: string;
  hoanoCharPlaceholder: string;
  hoanoTagsLabel: string;
  hoanoTagsPlaceholder: string;
  hoanoNoteLabel: string;
  hoanoNotePlaceholder: string;
  hoanoImageLabel: string;
  hoanoImageUploadPrompt: string;
  hoanoImageReplacePrompt: string;
  hoanoPinLabel: string;
  hoanoPinPlaceholder: string;
  hoanoSubmitBtn: string;
  hoanoSubmittingBtn: string;
  hoanoSuccessTemplate: string;
  panelKhoanhTitle: string;
  panelKhoanhSubtitle: string;
  khoanhGoHoaNoBtn: string;
  khoanhOpenFullBtn: string;
  khoanhEmptyTitle: string;
  khoanhEmptySubtitle: string;
  khoanhEmptyCtaBtn: string;
  khoanhFolderCountTemplate: string;
  khoanhFolderOpenText: string;
  khoanhViewCollectionText: string;
  khoanhBackToListBtn: string;
  khoanhCharPrefix: string;
  khoanhArtistPrefix: string;
  fullGalleryHeaderTitle: string;
  fullGalleryMainTitle: string;
  fullGalleryMainSubtitle: string;
  fullGalleryUploadBtn: string;
  fullGalleryFolderHeading: string;
  fullGalleryFolderSubheading: string;
  fullGalleryEmptyTitle: string;
  fullGalleryEmptySubtitle: string;
  fullGalleryEmptyBtn: string;
  fullGalleryCardCountTemplate: string;
  fullGalleryViewText: string;
  fullGalleryBackListBtn: string;
  fullGalleryUploadModalTitle: string;
  panelDuyettranhTitle: string;
  panelDuyettranhSubtitle: string;
  reviewLockedTitleTemplate: string;
  reviewLockedSubtitle: string;
  reviewUnlockBtn: string;
  reviewEmptyText: string;
  reviewPendingBadge: string;

  // 7. Gop Idea Panel & Detail Modal
  panelIdeaTitle: string;
  panelIdeaSubtitle: string;
  ideaSendTabText: string;
  ideaReadTabTemplate: string;
  ideaContentPlaceholder: string;
  ideaAuthorPlaceholder: string;
  ideaSubmitBtn: string;
  ideaSubmittingBtn: string;
  ideaSuccessText: string;
  ideaListTitleTemplate: string;
  ideaListSubtitle: string;
  ideaRefreshBtn: string;
  ideaEmptyText: string;
  ideaEmptyWriteFirstBtn: string;
  ideaReadBigText: string;
  ideaLikeBtn: string;
  ideaLikedBtn: string;
  ideaAnonymousName: string;
  ideaModalHeaderLabel: string;
  ideaModalFromPrefix: string;
  ideaModalLikeHint: string;
  ideaModalLikedHint: string;
  ideaModalCommentsHeadingTemplate: string;
  ideaModalCommentsEmpty: string;
  ideaModalGuestReplyNotice: string;
  ideaModalGuestUnlockBtn: string;

  // 8. Sth about char, Partners, Playlist & Announcement History
  panelNotesTitle: string;
  panelNotesSubtitle: string;
  notesSearchPlaceholder: string;
  notesEmptyTitle: string;
  notesEmptyGuestSubtitle: string;
  notesCardCountTemplate: string;
  notesCardViewListDesktop: string;
  notesCardViewListMobile: string;
  notesDetailSubheaderTemplate: string;
  notesDetailEmptyTitleTemplate: string;
  notesDetailEmptyGuestSubtitle: string;
  notesModalUpdatedPrefix: string;
  panelPartnersTitle: string;
  panelPartnersSubtitle: string;
  partnersCountTemplate: string;
  partnersMissingFbTemplate: string;
  partnersMissingDcTemplate: string;
  panelPlaylistTitle: string;
  panelPlaylistSubtitle: string;
  playlistExpandBtn: string;
  playlistSearchPlaceholder: string;
  playlistPreviewBadge: string;
  playlistAutoLookupBadge: string;
  playlistModalTitleTemplate: string;
  playlistModalSubtitle: string;
  playlistModalFooter: string;
  annHistoryModalTitleTemplate: string;
  annHistoryModalSubtitle: string;
  annHistoryEmptyTitle: string;
  annHistoryEmptyGuestSubtitle: string;
  annHistoryLiveBadge: string;
}

export interface AnnouncementItem {
  id: string;
  content: string;
  createdAt: number;
}

export interface AquariumSyncPayload {
  characters: Character[];
  defaultTags: string[];
  roleplayScenarios: RoleplayScenario[];
  characterNotes: CharacterNote[];
  partners?: PartnerProfile[];
  connectLinks: ConnectLinks;
  webMusic: PlaylistItem[];
  artworks: Artwork[];
  submittedIdeas: IdeaSubmission[];
  siteTitles: SiteTitles;
  announcement: string;
  announcementHistory?: AnnouncementItem[];
}

export interface AquariumSyncSnapshot {
  version: number;
  updatedAt: number;
  updatedBy?: string;
  data: AquariumSyncPayload;
}


