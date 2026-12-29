import { defineStore } from 'pinia';
import type { SkillItem, SkillListParams, SkillState, EditSkillParams } from './types';
import {
  getCreateUserListApi,
  getSkillsListApi,
  onOffLineSkillApi,
  delSkillApi,
  uploadSkillZipApi,
  editSkillInfoApi,
  getAllSkillsListApi,
  getSkillDetailApi,
  getFileContentApi,
  saveSkillAllFileApi,
} from '@chatbi/shared/api/skill';
import { PERSONALIZATION_SKILLS } from '@chatbi/shared/constants/enum';
import { useTopicStore } from '@chatbi/shared/store';

export const useSkillStore = defineStore('Skill-store', {
  state: (): SkillState => ({
    skillsList: [],
    createUserList: [],
    page: 1,
    pageCount: 1,
    searchInput: '',
    selectedCreateUser: '全部创建人',
    uploadSkillModalVisible: false,
    confirmBtnLoading: false,
    editConfirmBtnLoading: false,
    allSkillsList: [],
    allSkillsSearchInput: '',
    selectAll: false,
    // SkillDetail
    skillDetailInfo: {},
    skillDetailTreeData: [],
    skillDetailSaveLoading: false,
    skillDetailSavePublishLoading: false,
    skillDetailFileLoading: false,
    loadingMore: false,
    noMoreData: false,
  }),

  getters: {
    agentId(): number | null {
      return useTopicStore().usedAgent?.id;
    },
    selectedSkillCount: (state) => state.allSkillsList.filter((item) => item.selected).length,
    selectedSkillsNameArr: (state) => state.allSkillsList.filter((item) => item.selected).map((item) => item.name),
  },

  actions: {
    // 获取技能列表参数
    getSkillsListParams() {
      return {
        keyword: this.searchInput.trim(),
        creator: this.selectedCreateUser === '全部创建人' ? '' : this.selectedCreateUser,
        page: this.page,
        pageSize: 15,
        agentId: this.agentId,
      };
    },

    // 获取 skill 列表（非追加模式：重置页码，重新加载）
    async fetchSkillsList() {
      try {
        this.page = 1;
        this.noMoreData = false;
        const res = await getSkillsListApi(this.getSkillsListParams());
        const { data } = res;
        this.skillsList = data.items;
        this.pageCount = data.totalPages;
        // 判断是否还有更多数据
        if (this.page >= data.totalPages) {
          this.noMoreData = true;
        }
      } catch (err) {
        console.log(err);
      }
    },

    // 追加加载更多 skill 列表
    async loadMoreSkills() {
      // 如果正在加载或已无更多数据，直接返回
      if (this.loadingMore || this.noMoreData) {
        return;
      }
      try {
        this.page++;
        this.loadingMore = true;
        const res = await getSkillsListApi(this.getSkillsListParams());
        const { data } = res;
        this.skillsList = [...this.skillsList, ...data.items];
        this.pageCount = data.totalPages;
        // 判断是否还有更多数据
        if (this.page >= data.totalPages) {
          this.noMoreData = true;
        }
      } catch (err) {
        console.log(err);
        // 追加模式请求失败时，回退页码
        this.page--;
      } finally {
        this.loadingMore = false;
      }
    },

    // 获取创建人列表
    async fetchCreatorList() {
      try {
        const res = await getCreateUserListApi({ agentId: this.agentId });
        const { data } = res;
        const arr = data.map((item: string) => ({
          value: item,
          label: item,
        }));
        arr.unshift({
          value: '全部创建人',
          label: '全部创建人',
        });
        this.createUserList = arr;
      } catch (err) {
        console.log(err);
      }
    },

    // skill 上线/下线
    async onOffLineSkill(skill: SkillItem) {
      try {
        await onOffLineSkillApi({
          skillName: skill.name,
          status: skill.status === 'offline' ? 'online' : 'offline',
          agentId: this.agentId,
        });
        this.fetchSkillsList();
        return true;
      } catch (err) {
        console.log(err);
        return false;
      }
    },

    // 删除 skill
    async deleteSkill(skill: SkillItem) {
      try {
        await delSkillApi({ skillName: skill.name, agentId: this.agentId });
        this.fetchSkillsList();
        return true;
      } catch (err) {
        console.log(err);
        return false;
      }
    },

    // 上传 skill 压缩包
    async uploadSkillZip(formData: FormData, isUniversalSkill: boolean) {
      try {
         if (!isUniversalSkill) {
          formData.append('agentId', String(this.agentId));
        }
        await uploadSkillZipApi(formData);
        this.fetchSkillsList();
        this.fetchCreatorList();
        return true;
      } catch (err) {
        console.log(err);
        return false;
      }
    },

    // 编辑 skill 信息
    async editSkillInfo(params: EditSkillParams) {
      try {
        this.editConfirmBtnLoading = true;
        await editSkillInfoApi({ ...params, agentId: this.agentId });
        return true;
      } catch (err) {
        console.log(err);
        return false;
      } finally {
        this.editConfirmBtnLoading = false;
      }
    },

    // 获取所有上线 skill 列表（不分页）
    async fetchAllSkillsList() {
      try {
        const res = await getAllSkillsListApi({
          keyword: this.allSkillsSearchInput.trim(),
          status: 'online',
          agentId: this.agentId,
        });
        const { data } = res;
        // 记住当前已选技能的 name 集合，避免组件重新挂载后选中状态丢失
        const currentSelectedNames = new Set(
          this.allSkillsList.filter((item) => item.selected).map((item) => item.name),
        );
        this.allSkillsList = data.map((item: SkillItem) => {
          let type = '通用技能';
          if(PERSONALIZATION_SKILLS.includes(item['name'])){
            type = '个性化技能';
          }
          return {
            ...item,
            selected: currentSelectedNames.has(item.name),
            type,
          };
        });
        // 同步全选状态
        this.selectAll = this.allSkillsList.length > 0 && this.allSkillsList.every((item) => item.selected);
      } catch (err) {
        console.log(err);
      }
    },

    // 切换单个 skill 选中状态
    toggleSkillSelection(index: number) {
      this.allSkillsList[index].selected = !this.allSkillsList[index].selected;
    },

    // 全选/取消全选
    toggleSelectAll(value: boolean) {
      this.selectAll = value;
      this.allSkillsList.forEach((item) => {
        item.selected = value;
      });
    },

    // 获取 skill 详情
    async fetchSkillDetail(skillName: string) {
      try {
        const res = await getSkillDetailApi({ skillName, agentId: this.agentId });
        const { data } = res;
        this.skillDetailInfo = data;
        this.skillDetailTreeData = data.fileTree || [];
        return data;
      } catch (err) {
        console.log(err);
        return null;
      }
    },

    // 获取文件内容
    async fetchFileContent(skillName: string, filePath: string) {
      try {
        this.skillDetailFileLoading = true;
        const res = await getFileContentApi({ skillName, filePath, agentId: this.agentId });
        const { data } = res;
        return data;
      } catch (err) {
        console.log(err);
        return null;
      } finally {
        this.skillDetailFileLoading = false;
      }
    },

    // 保存 skill 文件
    async saveSkillFiles(params: { skillName: string; files: unknown[]; publish?: boolean }) {
      try {
        if (params.publish) {
          this.skillDetailSavePublishLoading = true;
        } else {
          this.skillDetailSaveLoading = true;
        }
        await saveSkillAllFileApi({ ...params, agentId: this.agentId });
        return true;
      } catch (err) {
        console.log(err);
        return false;
      } finally {
        if (params.publish) {
          this.skillDetailSavePublishLoading = false;
        } else {
          this.skillDetailSaveLoading = false;
        }
      }
    },
  },
});
