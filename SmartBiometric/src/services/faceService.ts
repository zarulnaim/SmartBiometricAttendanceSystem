const API_BASE_URL = 'http://YOUR_BACKEND_URL/api';

export type FaceRegisterPayload = {
  workerId: string;
  frontImage: string;
  leftImage: string;
  rightImage: string;
};

export type FaceRegisterResponse = {
  success: boolean;
  message: string;
};

const getFileObject = (uri: string, name: string) => ({
  uri,
  type: 'image/jpeg',
  name,
});

export const registerFace = async (
  payload: FaceRegisterPayload,
): Promise<FaceRegisterResponse> => {
  try {
    const formData = new FormData();

    formData.append('workerId', payload.workerId);
    formData.append(
      'frontImage',
      getFileObject(payload.frontImage, 'front.jpg') as any,
    );
    formData.append(
      'leftImage',
      getFileObject(payload.leftImage, 'left.jpg') as any,
    );
    formData.append(
      'rightImage',
      getFileObject(payload.rightImage, 'right.jpg') as any,
    );

    const response = await fetch(`${API_BASE_URL}/face/register`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();

    return {
      success: data.success,
      message: data.message || 'Face registration completed',
    };
  } catch (error) {
    return {
      success: false,
      message: 'Failed to register face',
    };
  }
};