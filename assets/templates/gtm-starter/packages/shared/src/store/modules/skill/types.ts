export interface SkillItem {
  name: string;
  description: string;
  creator: string;
  createdTime: string;
  status: string;
  type?: string;
}

export interface AllSkillItem extends SkillItem {
  selected: boolean;
}

export interface SkillListParams {
  keyword?: string;
  creator?: string;
  page?: number;
  pageSize?: number;
  agentId?: number | null;
}

export interface EditSkillParams {
  skillName: string;
  newName?: string;
  newDescription?: string;
}

export interface SkillState {
  skillsList: SkillItem[];
  createUserList: { value: string; label: string }[];
  page: number;
  pageCount: number;
  searchInput: string;
  selectedCreateUser: string;
  uploadSkillModalVisible: boolean;
  confirmBtnLoading: boolean;
  // SkillEditModal
  editConfirmBtnLoading: boolean;
  // SkillSelect
  allSkillsList: AllSkillItem[];
  allSkillsSearchInput: string;
  selectAll: boolean;
  // SkillDetail
  skillDetailInfo: Record<string, any>;
  skillDetailTreeData: any[];
  skillDetailSaveLoading: boolean;
  skillDetailSavePublishLoading: boolean;
  skillDetailFileLoading: boolean;
  loadingMore: boolean;
  noMoreData: boolean;
}
