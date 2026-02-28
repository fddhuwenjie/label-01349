-- 情侣点菜数据库初始化脚本
USE couple_order;

-- 用户表
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `nickname` VARCHAR(50) NOT NULL,
  `avatar` VARCHAR(255) DEFAULT NULL,
  `phone` VARCHAR(20) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 情侣关系表
CREATE TABLE IF NOT EXISTS `couples` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `user1_id` INT NOT NULL,
  `user2_id` INT DEFAULT NULL,
  `invite_code` VARCHAR(10) UNIQUE NOT NULL,
  `status` ENUM('pending', 'active') DEFAULT 'pending',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user1_id`) REFERENCES `users`(`id`),
  FOREIGN KEY (`user2_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 餐厅表
CREATE TABLE IF NOT EXISTS `restaurants` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT,
  `address` VARCHAR(255),
  `cover_image` VARCHAR(255),
  `rating` DECIMAL(2,1) DEFAULT 5.0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 菜品分类表
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `restaurant_id` INT NOT NULL,
  `name` VARCHAR(50) NOT NULL,
  `sort_order` INT DEFAULT 0,
  FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 菜品表
CREATE TABLE IF NOT EXISTS `dishes` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `category_id` INT NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT,
  `price` DECIMAL(10,2) NOT NULL,
  `image` VARCHAR(255),
  `is_spicy` TINYINT DEFAULT 0,
  `is_hot` TINYINT DEFAULT 0,
  `sales` INT DEFAULT 0,
  `sort_order` INT DEFAULT 0,
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 订单表
CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `couple_id` INT NOT NULL,
  `restaurant_id` INT NOT NULL,
  `table_number` VARCHAR(10) DEFAULT NULL,
  `total_amount` DECIMAL(10,2) NOT NULL,
  `status` ENUM('pending', 'confirmed', 'preparing', 'completed', 'cancelled') DEFAULT 'pending',
  `note` TEXT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`),
  FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 订单明细表
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `order_id` INT NOT NULL,
  `dish_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  `price` DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`),
  FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 云购物车表（情侣共享）
CREATE TABLE IF NOT EXISTS `cart_items` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `couple_id` INT NOT NULL,
  `restaurant_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `dish_id` INT NOT NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_cart` (`couple_id`, `restaurant_id`, `user_id`, `dish_id`),
  FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`),
  FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants`(`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`),
  FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 管理员表
CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `username` VARCHAR(50) UNIQUE NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `nickname` VARCHAR(50),
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==================== 模拟数据 ====================

-- 管理员 (密码: admin123，PBKDF2 哈希，格式: salt:hash)
INSERT INTO `admins` (`username`, `password`, `nickname`) VALUES
('admin', '00194223886fa16fd3e4f3ed2e3092a9:ebc3ee1b01a4a66fd0ae5201b9c4f826576ca05431048b824cb66a555e7499d3efece395553f63b2d3e2ae22aab71dc61432f9f395a741ade1bdaadd662f0398', '超级管理员');

-- 用户（avatar 留空，前端使用 CSS 渲染昵称首字作为头像，无外部服务依赖）
INSERT INTO `users` (`nickname`, `avatar`, `phone`) VALUES
('小明', '', '13800138001'),
('小红', '', '13800138002'),
('阿杰', '', '13800138003'),
('美美', '', '13800138004');

-- 情侣关系
INSERT INTO `couples` (`user1_id`, `user2_id`, `invite_code`, `status`) VALUES
(1, 2, 'LOVE2024', 'active'),
(3, 4, 'SWEET99', 'active');

-- 餐厅（使用真实餐厅环境图片）
INSERT INTO `restaurants` (`name`, `description`, `address`, `cover_image`, `rating`) VALUES
('浪漫西餐厅', '适合情侣约会的浪漫西餐厅，氛围感十足', '北京市朝阳区三里屯路19号', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&h=600&fit=crop', 4.9),
('日式居酒屋', '温馨的日式小馆，适合两人小酌', '上海市静安区南京西路1788号', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&h=600&fit=crop', 4.8),
('川味小厨', '地道川菜，辣的过瘾，爱的火热', '广州市天河区体育西路123号', 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800&h=600&fit=crop', 4.7);

-- 菜品分类 - 浪漫西餐厅
INSERT INTO `categories` (`restaurant_id`, `name`, `sort_order`) VALUES
(1, '前菜', 1),
(1, '主菜', 2),
(1, '甜品', 3),
(1, '饮品', 4);

-- 菜品 - 浪漫西餐厅（西餐菜品图片）
INSERT INTO `dishes` (`category_id`, `name`, `description`, `price`, `image`, `is_spicy`, `is_hot`, `sales`, `sort_order`) VALUES
-- 前菜
(1, '凯撒沙拉', '新鲜罗马生菜配帕玛森芝士', 48.00, 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400&h=400&fit=crop', 0, 0, 128, 1),
(1, '蒜香烤面包', '香脆蒜香黄油烤面包', 28.00, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=400&fit=crop', 0, 1, 86, 2),
(1, '奶油蘑菇汤', '浓郁奶油配野生菌菇', 38.00, 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?w=400&h=400&fit=crop', 0, 1, 156, 3),
-- 主菜
(2, '菲力牛排', '精选菲力牛排配黑椒汁', 268.00, 'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=400&h=400&fit=crop', 0, 1, 234, 1),
(2, '香煎三文鱼', '挪威三文鱼配柠檬黄油汁', 158.00, 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400&h=400&fit=crop', 0, 1, 198, 2),
(2, '意大利面', '番茄肉酱意大利面', 68.00, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&h=400&fit=crop', 0, 1, 312, 3),
-- 甜品
(3, '提拉米苏', '意式经典甜品', 58.00, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400&h=400&fit=crop', 0, 0, 189, 1),
(3, '焦糖布丁', '法式焦糖烤布丁', 42.00, 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400&h=400&fit=crop', 0, 0, 145, 2),
(3, '巧克力熔岩蛋糕', '热巧克力流心蛋糕', 68.00, 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=400&h=400&fit=crop', 0, 0, 267, 3),
-- 饮品
(4, '红酒', '法国波尔多红葡萄酒', 188.00, 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=400&h=400&fit=crop', 0, 0, 98, 1),
(4, '鲜榨橙汁', '新鲜现榨橙汁', 38.00, 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400&h=400&fit=crop', 0, 0, 176, 2);

-- 菜品分类 - 日式居酒屋
INSERT INTO `categories` (`restaurant_id`, `name`, `sort_order`) VALUES
(2, '刺身', 1),
(2, '烤物', 2),
(2, '主食', 3),
(2, '酒水', 4);

-- 菜品 - 日式居酒屋（日料图片）
INSERT INTO `dishes` (`category_id`, `name`, `description`, `price`, `image`, `is_spicy`, `is_hot`, `sales`, `sort_order`) VALUES
-- 刺身
(5, '三文鱼刺身', '挪威三文鱼厚切', 68.00, 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400&h=400&fit=crop', 0, 0, 245, 1),
(5, '金枪鱼刺身', '蓝鳍金枪鱼', 88.00, 'https://images.unsplash.com/photo-1534482421-64566f976cfa?w=400&h=400&fit=crop', 0, 0, 178, 2),
(5, '刺身拼盘', '三文鱼+甜虾+金枪鱼', 128.00, 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=400&h=400&fit=crop', 0, 0, 156, 3),
-- 烤物
(6, '日式烤鸡串', '照烧鸡肉串', 38.00, 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=400&h=400&fit=crop', 0, 1, 234, 1),
(6, '烤鳗鱼', '蒲烧鳗鱼', 68.00, 'https://images.unsplash.com/photo-1580822184713-fc5400e7fe10?w=400&h=400&fit=crop', 0, 1, 167, 2),
(6, '烤秋刀鱼', '盐烤秋刀鱼', 35.00, 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400&h=400&fit=crop', 0, 1, 198, 3),
-- 主食
(7, '豚骨拉面', '浓厚豚骨汤底', 42.00, 'https://images.unsplash.com/photo-1557872943-16a5ac26437e?w=400&h=400&fit=crop', 0, 1, 289, 1),
(7, '鳗鱼饭', '蒲烧鳗鱼盖饭', 78.00, 'https://images.unsplash.com/photo-1590301157890-4810ed352733?w=400&h=400&fit=crop', 0, 1, 212, 2),
(7, '寿司拼盘', '精选12贯寿司', 128.00, 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=400&h=400&fit=crop', 0, 0, 345, 3),
-- 酒水
(8, '清酒', '獭祭纯米大吟酿', 88.00, 'https://images.unsplash.com/photo-1516100882582-96c3a05fe590?w=400&h=400&fit=crop', 0, 0, 134, 1),
(8, '梅子酒', '日本青梅酒', 45.00, 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=400&fit=crop', 0, 0, 267, 2);

-- 菜品分类 - 川味小厨
INSERT INTO `categories` (`restaurant_id`, `name`, `sort_order`) VALUES
(3, '凉菜', 1),
(3, '热菜', 2),
(3, '汤品', 3),
(3, '饮品', 4);

-- 菜品 - 川味小厨（川菜图片）
INSERT INTO `dishes` (`category_id`, `name`, `description`, `price`, `image`, `is_spicy`, `is_hot`, `sales`, `sort_order`) VALUES
-- 凉菜
(9, '夫妻肺片', '经典川式凉菜，麻辣鲜香', 38.00, 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=400&fit=crop', 1, 0, 189, 1),
(9, '蒜泥白肉', '蒜香浓郁，肉质细嫩', 35.00, 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop', 0, 0, 156, 2),
(9, '口水鸡', '红油浇淋，麻辣爽口', 42.00, 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=400&h=400&fit=crop', 1, 0, 234, 3),
-- 热菜
(10, '水煮鱼', '鲜辣嫩滑，鱼肉鲜美', 88.00, 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=400&h=400&fit=crop', 1, 1, 312, 1),
(10, '辣子鸡', '干香麻辣，外酥里嫩', 58.00, 'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=400&h=400&fit=crop', 1, 1, 267, 2),
(10, '麻婆豆腐', '麻辣鲜香，下饭神器', 28.00, 'https://images.unsplash.com/photo-1582576163090-09d3b6f8a969?w=400&h=400&fit=crop', 1, 1, 398, 3),
(10, '回锅肉', '肥而不腻，香辣可口', 48.00, 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop', 1, 1, 245, 4),
-- 汤品
(11, '酸辣汤', '酸辣开胃，醒神暖胃', 25.00, 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&h=400&fit=crop', 1, 1, 178, 1),
(11, '紫菜蛋花汤', '清淡鲜美，老少皆宜', 18.00, 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?w=400&h=400&fit=crop', 0, 1, 234, 2),
-- 饮品
(12, '酸梅汤', '冰镇酸梅汤，解辣必备', 12.00, 'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=400&h=400&fit=crop', 0, 0, 456, 1),
(12, '柠檬水', '新鲜柠檬片，清凉解渴', 15.00, 'https://images.unsplash.com/photo-1523677011781-c91d1bbe2f9e?w=400&h=400&fit=crop', 0, 0, 289, 2);
