// Nhóm mod tự đặt tên (SFW, NSFW, Bikini...) — Đạt chốt 15/12/2026.
// Mỗi mod thuộc đúng 1 nhóm (hoặc không nhóm nào), tên nhóm lưu trong
// mod.json (trường `group`). Chỉ tag Character và Skin mới xếp nhóm;
// mod tag khác vẫn giữ tên nhóm đã lưu nhưng không hiện theo nhóm, đổi
// tag về Character/Skin thì nhóm hiện lại. Nhóm chỉ để sắp xếp hiển
// thị: luật bật mod và Apply không đổi.
//
// Mỗi nhân vật một bộ tên nhóm riêng (Đạt chốt 31/12/2026): tên nhóm
// đã biết của nhân vật nào chỉ lấy từ các mod của chính nhân vật đó,
// không tính chung toàn kho — tạo nhóm cho Ellen thì gợi ý khi sửa
// mod Grace không hiện tên nhóm của Ellen. Nhóm không còn mod nào
// dùng tự biến khỏi gợi ý. Thứ tự nhóm: theo thứ tự tên nhóm xuất
// hiện đầu tiên trong danh sách mod của nhân vật đó. Tên nhóm so
// khớp không phân biệt hoa/thường để "sfw" không thành nhóm riêng
// cạnh "SFW" (trong cùng một nhân vật).

import type { ModTag } from './ModTag';

export function normalizeGroupName(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

export function isGroupableTag(tag: ModTag): boolean {
    return tag === 'character' || tag === 'skin';
}

// Tên nhóm chuẩn: nếu đã có tên trùng (khác hoa/thường) trong danh
// sách đã biết thì dùng lại cách viết cũ, không thì dùng tên vừa gõ
// (đã cắt khoảng trắng thừa).
export function canonicalGroupName(name: unknown, knownGroups: string[]): string {
    const trimmed = normalizeGroupName(name);
    if (!trimmed) return '';
    const existing = (knownGroups || []).find(
        known => normalizeGroupName(known).toLowerCase() === trimmed.toLowerCase()
    );
    return existing ? normalizeGroupName(existing) : trimmed;
}

// Danh sách tên nhóm đã biết, sạch và không trùng: bỏ tên rỗng, trùng
// hoa/thường chỉ giữ tên đầu tiên (giữ thứ tự đầu vào). Dùng cho danh
// sách gợi ý khi gán nhóm và thứ tự heading nhóm.
export function cleanKnownGroups(names: unknown): string[] {
    if (!Array.isArray(names)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const name of names) {
        const trimmed = normalizeGroupName(name);
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        result.push(trimmed);
    }
    return result;
}

// Bộ tên nhóm riêng của một nhân vật: tên nhóm đang thật sự dùng trên
// các mod của chính nhân vật đó, theo thứ tự xuất hiện đầu tiên.
// Nhân vật rỗng/không có mod nào thì trả danh sách rỗng.
export function groupNamesForCharacter<T extends { character?: unknown; group?: unknown }>(
    mods: T[] | null | undefined,
    character: unknown,
): string[] {
    if (typeof character !== 'string' || !character) return [];
    return cleanKnownGroups(
        (mods || [])
            .filter(mod => mod && mod.character === character)
            .map(mod => mod.group),
    );
}

export interface ModGroupSection<T> {
    // '' = mod chưa vào nhóm (không hiện dòng tên nhóm).
    name: string;
    mods: T[];
}

// Chia danh sách mod ĐÃ LỌC + ĐÃ XẾP thành các đoạn hiển thị: mod chưa
// nhóm trước (giữ nguyên thứ tự xếp), rồi từng nhóm theo thứ tự đã
// biết. Trong mỗi đoạn thứ tự xếp cũ giữ nguyên (ghim vẫn lên đầu đoạn
// của nó). enabled=false (không phải khung nhìn 1 nhân vật cụ thể,
// hoặc đang lọc tag không xếp nhóm được) thì trả về đúng 1 đoạn
// không tên như giao diện cũ.
export function buildModGroupSections<T extends { group?: unknown }>(
    mods: T[],
    knownGroups: string[],
    getTag: (mod: T) => ModTag,
    enabled: boolean,
): ModGroupSection<T>[] {
    if (!enabled) return [{ name: '', mods: [...mods] }];
    const ungrouped: T[] = [];
    const byKey = new Map<string, ModGroupSection<T>>();
    for (const mod of mods) {
        const name = isGroupableTag(getTag(mod)) ? normalizeGroupName(mod.group) : '';
        if (!name) {
            ungrouped.push(mod);
            continue;
        }
        const key = name.toLowerCase();
        let section = byKey.get(key);
        if (!section) {
            section = { name: canonicalGroupName(name, knownGroups), mods: [] };
            byKey.set(key, section);
        }
        section.mods.push(mod);
    }
    const order = new Map(cleanKnownGroups(knownGroups).map((name, i) => [name.toLowerCase(), i]));
    const groups = [...byKey.values()].sort((a, b) => {
        const ia = order.get(a.name.toLowerCase());
        const ib = order.get(b.name.toLowerCase());
        if (ia !== undefined && ib !== undefined) return ia - ib;
        if (ia !== undefined) return -1;
        if (ib !== undefined) return 1;
        return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
    const sections: ModGroupSection<T>[] = [];
    if (ungrouped.length > 0) sections.push({ name: '', mods: ungrouped });
    sections.push(...groups);
    return sections;
}
