const data = require("../constant/constant");
const mongoose = require("mongoose");
const Employee = require("../model/employee/employee.model");

module.exports = {
  getEmployees: async (req, res) => {
    const DEFAULT_LIMIT = 5;
    const DEFAULT_PAGE = 1;
    const MAX_LIMIT = 100;

    try {
      let limit =
        req.query.limit === undefined
          ? DEFAULT_LIMIT
          : parseInt(req.query.limit, 10);
      let page =
        req.query.page === undefined
          ? DEFAULT_PAGE
          : parseInt(req.query.page, 10);

      if (Number.isNaN(limit) || Number.isNaN(page)) {
        return res.status(400).send({
          code: 400,
          message: "Page or Limit has invalid type",
        });
      }

      if (limit <= 0) limit = DEFAULT_LIMIT;
      if (page <= 0) page = DEFAULT_PAGE;
      limit = Math.min(limit, MAX_LIMIT);

      const skip = (page - 1) * limit;

      const [employees, total] = await Promise.all([
        Employee.find().sort({ _id: -1 }).skip(skip).limit(limit).lean(),
        Employee.countDocuments(),
      ]);

      return res.status(200).send({
        code: 200,
        res: employees,
        pagination: {
          limit,
          page,
          totalItems: total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      console.error("getEmployees error:", error);
      return res.status(500).send({
        code: 500,
        message: "Internal server error",
      });
    }
  },
  createEmployee: async (req, res) => {
    try {
      const { first_name, last_name, email, gender } = req.body;

      //  Basic presence validation
      if (!first_name || !last_name || !email || !gender) {
        return res.status(400).json({
          message: "first_name, last_name, email, and gender are required",
        });
      }

      const normalizedEmail = email.toLowerCase().trim();
      const duplicateEmail = await Employee.findOne({ email: normalizedEmail });

      if (duplicateEmail) {
        return res.status(409).json({
          message: "An employee already exists with this email",
        });
      }

      // Create employee in the DB
      const newEmployee = await Employee.create({
        firstName: first_name,
        lastName: last_name,
        email: normalizedEmail,
        gender: gender,
      });

      return res.status(201).json({
        data: newEmployee,
        message: "New employee has been created",
      });
    } catch (error) {
      // Handle Mongoose schema validation errors (e.g., invalid email format or gender enum)
      if (error.name === "ValidationError") {
        const messages = Object.values(error.errors).map((val) => val.message);
        return res.status(400).json({ message: messages.join(", ") });
      }

      // Handle MongoDB unique index race condition (error code 11000)
      if (error.code === 11000) {
        return res.status(409).json({
          message: "An employee already exists with this email",
        });
      }

      console.error("createEmployee error:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  },

  updateEmployee: async (req, res) => {
    try {
      const { id } = req.params;
      const { first_name, last_name, email, gender } = req.body;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          code: 400,
          message: "Invalid employee id",
        });
      }

      if (!first_name || !last_name || !email || !gender) {
        return res.status(400).json({
          code: 400,
          message: "All fields are required",
        });
      }

      const updatedEmployee = await Employee.findByIdAndUpdate(
        id,
        {
          firstName: first_name,
          lastName: last_name,
          email,
          gender,
        },
        { returnDocument: "after", runValidators: true },
      );

      if (!updatedEmployee) {
        return res.status(404).json({
          code: 404,
          message: `Employee not found with id ${id}`,
        });
      }

      return res.status(200).json({
        code: 200,
        message: "Employee updated successfully",
        data: updatedEmployee,
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          code: 409,
          message: "Email already exists",
        });
      }
      return res.status(500).json({
        code: 500,
        message: error.message,
        reason: "Internal Server Error",
      });
    }
  },

  deleteEmployee: async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          code: 400,
          message: "Invalid employee id",
        });
      }

      const deletedEmployee = await Employee.findByIdAndDelete(id);

      if (!deletedEmployee) {
        return res.status(404).json({
          code: 404,
          message: `Employee not found with id ${id}`,
        });
      }

      return res.status(200).json({
        code: 200,
        message: "Employee deleted successfully",
      });
    } catch (error) {
      return res.status(500).json({
        code: 500,
        message: error.message,
        reason: "Internal Server Error",
      });
    }
  },

  patchEmployee: async (req, res) => {
    const { id } = req.params;
    const content = req.body;

    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).send({
          code: "400",
          message: "Invalid Employee Id",
        });
      }

      const allowedFields = ["firstName", "lastName", "email", "gender"];
      const updatedData = {};

      for (const key of allowedFields) {
        if (content && content[key] !== undefined) {
          updatedData[key] = content[key];
        }
      }

      if (Object.keys(updatedData).length === 0) {
        return res.status(400).send({
          code: "400",
          message: `Provide at least one valid field to update: ${allowedFields.join(", ")}`,
        });
      }

      if (typeof updatedData.email === "string") {
        updatedData.email = updatedData.email.trim().toLowerCase();
      }

      const foundEmployee = await Employee.findByIdAndUpdate(
        id,
        { $set: updatedData },
        {
          returnDocument: "after",
          runValidators: true,
        },
      );

      if (!foundEmployee) {
        return res.status(404).send({
          code: "404",
          message: "Employee not found, Please check your Id",
        });
      }

      return res.status(200).send({
        code: "200",
        data: foundEmployee,
      });
    } catch (error) {
      if (error.name === "ValidationError") {
        return res.status(400).send({
          code: "400",
          message: error.message,
        });
      }

      if (error.code === 11000) {
        return res.status(409).send({
          code: "409",
          message: "Email already exists",
        });
      }

      return res.status(500).send({
        code: "500",
        message: error.message,
        reason: "Internal Server Error",
      });
    }
  },
};
