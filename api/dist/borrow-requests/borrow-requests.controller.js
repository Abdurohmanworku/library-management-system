"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BorrowRequestsController = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
var BorrowStatus;
(function (BorrowStatus) {
    BorrowStatus["PENDING"] = "PENDING";
    BorrowStatus["APPROVED"] = "APPROVED";
    BorrowStatus["REJECTED"] = "REJECTED";
    BorrowStatus["RETURNED"] = "RETURNED";
})(BorrowStatus || (BorrowStatus = {}));
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
const roles_guard_1 = require("../auth/roles.guard");
const borrow_requests_service_1 = require("./borrow-requests.service");
const create_borrow_request_dto_1 = require("./dto/create-borrow-request.dto");
const update_borrow_request_dto_1 = require("./dto/update-borrow-request.dto");
let BorrowRequestsController = class BorrowRequestsController {
    service;
    constructor(service) {
        this.service = service;
    }
    create(req, dto) {
        return this.service.create(req.user.id, dto);
    }
    findMine(req) {
        return this.service.findMine(req.user.id);
    }
    findAll(status) {
        return this.service.findAll(status);
    }
    update(id, dto) {
        return this.service.update(id, dto);
    }
};
exports.BorrowRequestsController = BorrowRequestsController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_borrow_request_dto_1.CreateBorrowRequestDto]),
    __metadata("design:returntype", void 0)
], BorrowRequestsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('mine'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], BorrowRequestsController.prototype, "findMine", null);
__decorate([
    (0, common_1.Get)(),
    (0, roles_decorator_1.Roles)(client_1.Role.LIBRARIAN),
    __param(0, (0, common_1.Query)('status', new common_1.ParseEnumPipe(BorrowStatus, { optional: true }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], BorrowRequestsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, roles_decorator_1.Roles)(client_1.Role.LIBRARIAN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, update_borrow_request_dto_1.UpdateBorrowRequestDto]),
    __metadata("design:returntype", void 0)
], BorrowRequestsController.prototype, "update", null);
exports.BorrowRequestsController = BorrowRequestsController = __decorate([
    (0, common_1.Controller)('borrow-requests'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [borrow_requests_service_1.BorrowRequestsService])
], BorrowRequestsController);
//# sourceMappingURL=borrow-requests.controller.js.map