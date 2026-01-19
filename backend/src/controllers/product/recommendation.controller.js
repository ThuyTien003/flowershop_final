import Recommendation from '../../models/product/recommendation.model.js';

export const trackView = async (req, res) => {
  try {
    const { productId, sessionId } = req.body;
    const userId = req.user?.userId || null;

    if (!productId || !sessionId) {
      return res.status(400).json({
        success: false,
        message: 'ID sản phẩm và ID phiên là bắt buộc'
      });
    }

    await Recommendation.trackView(userId, sessionId, productId);

    res.json({
      success: true,
      message: 'Theo dõi lượt xem thành công'
    });
  } catch (error) {
    console.error('Lỗi khi theo dõi lượt xem:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi theo dõi lượt xem'
    });
  }
};

export const getPersonalizedRecommendations = async (req, res) => {
  try {
    const userId = req.user?.userId || null;
    const sessionId = req.query.sessionId || req.headers['x-session-id'];
    const limit = parseInt(req.query.limit) || 8;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'ID phiên là bắt buộc'
      });
    }

    const recommendations = await Recommendation.getPersonalizedRecommendations(
      userId,
      sessionId,
      limit
    );

    res.json({
      success: true,
      data: {
        recommendations,
        count: recommendations.length
      }
    });
  } catch (error) {
    console.error('Lỗi khi lấy đề xuất cá nhân:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy đề xuất cá nhân'
    });
  }
};

export const getSimilarProducts = async (req, res) => {
  try {
    const { productId } = req.params;
    const limit = parseInt(req.query.limit) || 8;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: 'ID sản phẩm là bắt buộc'
      });
    }

    const similar = await Recommendation.getSimilarProducts(
      parseInt(productId),
      limit
    );

    res.json({
      success: true,
      data: {
        products: similar,
        count: similar.length
      }
    });
  } catch (error) {
    console.error('Lỗi khi lấy sản phẩm tương tự:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy sản phẩm tương tự'
    });
  }
};
