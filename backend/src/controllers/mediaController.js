const fs = require("fs");
const path = require("path");
const Media = require("../models/Media");

const uploadMedia = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const media = await Media.create({
      filename: req.file.filename,
      type: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
    });

    return res.status(201).json({
      message: "Media uploaded successfully",
      data: media,
    });
  } catch (error) {
    return next(error);
  }
};

const getAllMedia = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.max(parseInt(req.query.limit || "8", 10), 1);
    const skip = (page - 1) * limit;

    const { search = "", type = "all", sortBy = "date-newest" } = req.query;

    const query = {};
    if (search.trim()) {
      query.filename = { $regex: search.trim(), $options: "i" };
    }

    if (type === "photo") {
      query.type = { $regex: "^image/" };
    } else if (type === "video") {
      query.type = { $regex: "^video/" };
    } else if (type === "pdf") {
      query.type = "application/pdf";
    }

    let sort = { uploadDate: -1 };
    switch (sortBy) {
      case "date-oldest":
        sort = { uploadDate: 1 };
        break;
      case "name-az":
        sort = { filename: 1 };
        break;
      case "name-za":
        sort = { filename: -1 };
        break;
      case "size-smallest":
        sort = { size: 1 };
        break;
      case "size-largest":
        sort = { size: -1 };
        break;
      case "date-newest":
      default:
        sort = { uploadDate: -1 };
        break;
    }

    const [items, totalItems] = await Promise.all([
      Media.find(query).sort(sort).skip(skip).limit(limit),
      Media.countDocuments(query),
    ]);

    const totalPages = Math.max(Math.ceil(totalItems / limit), 1);

    return res.json({
      items,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const downloadMedia = async (req, res, next) => {
  try {
    const { id } = req.params;
    const media = await Media.findById(id);

    if (!media) {
      return res.status(404).json({ message: "Media not found" });
    }

    const absolutePath = path.resolve(media.path);

    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({ message: "File missing on server" });
    }

    return res.download(absolutePath, media.filename);
  } catch (error) {
    return next(error);
  }
};

const deleteMedia = async (req, res, next) => {
  try {
    const { id } = req.params;
    const media = await Media.findById(id);

    if (!media) {
      return res.status(404).json({ message: "Media not found" });
    }

    const absolutePath = path.resolve(media.path);
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }

    await Media.findByIdAndDelete(id);
    return res.json({ message: "Media deleted successfully" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  uploadMedia,
  getAllMedia,
  downloadMedia,
  deleteMedia,
};
