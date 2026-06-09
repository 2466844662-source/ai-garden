const DASHSCOPE_IMAGE_EDIT_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/image2image/image-synthesis';
const DASHSCOPE_TASK_URL = 'https://dashscope.aliyuncs.com/api/v1/tasks';
const API_KEY = process.env.DASHSCOPE_API_KEY;
const IMAGE_EDIT_MODEL = process.env.DASHSCOPE_IMAGE_EDIT_MODEL || 'wanx2.1-imageedit';

type DashScopeTaskResponse = {
  output?: {
    task_id?: string;
    task_status?: 'PENDING' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'UNKNOWN';
    results?: Array<{ url?: string }>;
    message?: string;
  };
  message?: string;
};

export function isAliyunImageEditConfigured(): boolean {
  return Boolean(API_KEY && API_KEY !== 'your_dashscope_api_key_here');
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeDataUrl(image: string) {
  if (image.startsWith('data:image')) return image;
  return `data:image/png;base64,${image}`;
}

async function imageUrlToBase64(url: string): Promise<string | null> {
  const response = await fetch(url);
  if (!response.ok) return null;
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer).toString('base64');
}

async function pollDashScopeTask(taskId: string): Promise<string | null> {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    await sleep(attempt < 4 ? 1500 : 2500);
    const response = await fetch(`${DASHSCOPE_TASK_URL}/${taskId}`, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
      },
    });
    if (!response.ok) throw new Error(`DashScope task polling failed: ${response.status}`);
    const data = (await response.json()) as DashScopeTaskResponse;
    const status = data.output?.task_status;
    if (status === 'SUCCEEDED') {
      const url = data.output?.results?.[0]?.url;
      return url ? imageUrlToBase64(url) : null;
    }
    if (status === 'FAILED') {
      throw new Error(data.output?.message || data.message || 'DashScope image edit failed.');
    }
  }
  throw new Error('DashScope image edit timed out.');
}

export async function generateAliyunEditedGardenImage({
  baseImage,
  prompt,
}: {
  baseImage?: string | null;
  prompt: string;
}): Promise<string | null> {
  if (!isAliyunImageEditConfigured() || !baseImage?.startsWith('data:image')) return null;

  try {
    const response = await fetch(DASHSCOPE_IMAGE_EDIT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        'X-DashScope-Async': 'enable',
      },
      body: JSON.stringify({
        model: IMAGE_EDIT_MODEL,
        input: {
          function: 'description_edit',
          prompt,
          base_image_url: normalizeDataUrl(baseImage),
        },
        parameters: {
          n: 1,
        },
      }),
    });

    if (!response.ok) throw new Error(`DashScope image edit failed: ${response.status}`);
    const data = (await response.json()) as DashScopeTaskResponse;
    const taskId = data.output?.task_id;
    if (!taskId) throw new Error(data.message || 'DashScope image edit did not return task_id.');
    return pollDashScopeTask(taskId);
  } catch (error) {
    console.error('Aliyun image edit error:', error);
    return null;
  }
}
