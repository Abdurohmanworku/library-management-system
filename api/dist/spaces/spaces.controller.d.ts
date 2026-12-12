import { SpacesService } from './spaces.service';
export declare class SpacesController {
    private readonly spacesService;
    constructor(spacesService: SpacesService);
    findAll(): any;
    findOne(id: number): Promise<any>;
}
