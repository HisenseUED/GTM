import axios from '@chatbi/shared/lib/api.request';

const mockResponse = async (data, delay = 500) => {
  return new Promise((resolve) => {
    setTimeout(() => resolve(data), delay);
  });
};

// 获取skill类型 下拉框 List
export const getTypeListApi = async () => {
  return mockResponse([]);
};

// 获取skill创建人 下拉框 List
export const getCreateUserListApi = (data: object) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/list/creators',
    method: 'post',
    data,
  });
};

// 获取skill List 分页
export const getSkillsListApi = (data: object) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/list/page',
    method: 'post',
    data,
  });
};

// 获取所有skill List 不分页
export const getAllSkillsListApi = (data: object) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/list',
    method: 'post',
    data,
  });
};

// skill 上线/下线
export const onOffLineSkillApi = (data: object) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/status/update',
    method: 'post',
    data,
  });
};

// skill 删除
export const delSkillApi = (data: object) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/status/delete',
    method: 'post',
    data,
  });
};

// 上传skill压缩包
export const uploadSkillZipApi = (file: FormData) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/upload',
    method: 'post',
    data: file,
  });
};

// 根据名称获取技能详情
export const getSkillDetailApi = (data: object) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/detail',
    method: 'post',
    data,
  });
};

// 获取skill中某个文件的内容
export const getFileContentApi = (data: object) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/file/content',
    method: 'post',
    data,
  });
};

// 保存skill所有查看或改动的文件
export const saveSkillAllFileApi = (data: object) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/files/save',
    method: 'post',
    data,
  });
};

// 编辑skill
export const editSkillInfoApi = (data: object) => {
  return axios.request({
    url: '/chat-bi/skill-proxy/skills/info/update',
    method: 'post',
    data,
  });
};
