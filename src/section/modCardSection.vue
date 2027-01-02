<template>
    <div class="main-container">

        <div class="left-column">
        <leftMenu :tabs="presets" :translatedTabs="translatedPresets" @tabChange="handlePresetChange"
            ref="presetSelectorRef" fit-content>
            <template #up-button>
                <!-- Nhãn khung preset (Đạt dặn 21/11: để chữ Preset
                     thay mũi tên lên — mũi tên vốn chỉ trang trí,
                     không bấm được). -->
                <span class="preset-title">{{ $t('filter.preset') }}</span>
            </template>
            <template #down-button>
                <!-- Lề phải chừa 80px cho 2 nút bên phải (xóa + thêm),
                     mỗi nút rộng 40px. -->
                <s-tooltip style="margin-right: calc(100% - 80px);">
                    <s-icon-button slot="trigger" @click="handlePresetManageButtonClicked">
                        <s-icon type="menu"></s-icon>
                    </s-icon-button>

                    <p> {{ $t('buttons.managePreset') }} </p>
                </s-tooltip>

                <!-- Xóa preset đang chọn (Đạt dặn 20/11): nút thùng rác
                     kế bên nút thêm; bấm thì hộp xác nhận hiện lên.
                     Preset Mặc định không xóa được nên nút mờ đi — mờ
                     bằng opacity chứ không dùng disabled (nút disabled
                     của Sober biến mất hẳn, nhìn như thiếu nút). -->
                <s-tooltip>
                    <s-icon-button slot="trigger" @click="handlePresetDeleteButtonClicked"
                        :style="currentPreset === 'default' ? 'opacity: 0.35' : ''">
                        <!-- Sober không có sẵn icon 'delete' (type lạ thì
                             vẽ rỗng) nên dùng SVG thùng rác inline. -->
                        <s-icon>
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960">
                                <path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-600v520-520Z" />
                            </svg>
                        </s-icon>
                    </s-icon-button>
                    <p> {{ $t('buttons.deletePreset') }} </p>
                </s-tooltip>

                <s-tooltip>
                    <s-icon-button slot="trigger" @click="handlePresetAddButtonClicked">
                        <s-icon type="add"></s-icon>
                    </s-icon-button>
                    <p> {{ $t('buttons.addPreset') }} </p>
                </s-tooltip>
            </template>
        </leftMenu>
        <characterList ref="characterListRef" @itemChange="handleCharacterListChange" @search="handleCharacterSearch" />
        </div>
        <modCardManager id="mod-card-manager" :compactMode="compactMode" :cardWidth="cardWidth"
            :cardLayout="cardLayout" :fullImage="cardFullImage" ref="modCardManagerRef"
            @filtersCleared="handleFiltersCleared">
        </modCardManager>
        <modInfo :mod="displayModRef"></modInfo>
    </div>

    <div class="bottom">
        <div class="bottom-left">
            <!-- Bảng thao tác hàng loạt (nút mũi tên xuống) — dời sang
                 đầu trái thanh dưới (1.5.26). Menu bám nút gốc trình
                 duyệt (popover + anchor positioning, Chromium 156):
                 trình duyệt tự lo lớp trên cùng, bấm ra ngoài/Esc thì
                 đóng, bảng bám trên nút và tự lật xuống khi hết chỗ
                 phía trên — thay s-popup tự tính vị trí. -->
                <s-tooltip style="position: relative;">
                    <s-icon-button icon="image" class="OO-button batch-anchor-btn"
                        style="border: 5px solid var(--s-color-surface-container-high);transform: scale(1);"
                        slot="trigger" @click="toggleBatchPanel">
                        <s-icon type="chevron_down"></s-icon>
                    </s-icon-button>

                    <p style="line-height: 1.2;">
                        {{ $t('editDialog.batch-operation') }} </p>
                </s-tooltip>
                <!-- Bảng gọn: ôm sát hàng rộng nhất (hàng tag), không cố
                     định 760px nữa; nút + của cả 2 hàng đều ở mép phải.
                     Khung trắng ngoài như khung hộp sửa mod (Đạt dặn
                     20/11), đệm đều quanh nội dung. Nền ĐEN TUYỀN
                     #000000 (Đạt dặn 20/11): KHÔNG dùng
                     surface-container (theme của app định nghĩa nó là
                     #00000052, đen trong suốt 32%, nhìn xuyên thấy thẻ
                     mod phía sau) và KHÔNG dùng surface-container-low
                     (#222222 — trùng màu hàng + nút bấm, cả bảng thành
                     một khối xám phẳng, không phân biệt được). Hàng và
                     nút giữ màu gốc #222222 nên nổi rõ trên nền đen. -->
                <div id="batch-panel" popover="auto" ref="batchPanelRef" @beforetoggle="markBatchClosed" style="width: fit-content;height: max-content;background-color: #000000;border: 2px solid var(--s-color-outline-variant);border-radius: 12px;padding: 10px 6px;box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);box-sizing: border-box;">
                    <p style="margin: 0 20px 2px;font-size: 13px;color: var(--s-color-outline);">{{ $t('editDialog.batch-hint') }}</p>
                    <div class="OO-setting-bar">
                    <h3>{{ $t('editDialog.batch-set-character') }}</h3>
                    <div style="display: flex;align-items: center;gap: 8px;">
                        <!-- Ô nhập 200px cố định (không căng hết hàng);
                             position static để gỡ quy tắc absolute của
                             .OO-setting-bar s-text-field. -->
                        <s-text-field v-model="targetCharacter"
                            style="position: static;width: 200px;height: 40px;">
                        </s-text-field>
                        <s-icon-button type="filled" class="OO-icon-button"
                            @click="handleBatchSetCharacterButtonClicked">
                            <s-icon type="add"></s-icon>
                        </s-icon-button>
                    </div>
                </div>
                <!-- Đặt tag hàng loạt: chọn tag rồi bấm + (giống đặt nhân
                     vật hàng loạt ở trên). Chip thẳng + căn phải. -->
                <div class="OO-setting-bar">
                    <h3>{{ $t('editDialog.batch-set-tag') }}</h3>
                    <div style="display: flex;align-items: center;gap: 8px;flex: 1;min-width: 0;justify-content: flex-end;">
                        <chipRadioBar :items="batchTagItems" :translatedItems="translatedBatchTags"
                            @itemChange="handleBatchTagChange" ref="batchTagBarRef" straight />
                        <s-icon-button type="filled" class="OO-icon-button"
                            @click="handleBatchSetTagButtonClicked">
                            <s-icon type="add"></s-icon>
                        </s-icon-button>
                    </div>
                </div>
                <!-- Đặt nhóm hàng loạt (15/12/2026): gõ tên nhóm rồi
                     bấm +, hoặc bấm Bỏ nhóm để đưa mod ra khỏi nhóm.
                     Chỉ mod tag Character/Skin bị đổi. -->
                <div class="OO-setting-bar">
                    <h3>{{ $t('editDialog.batch-set-group') }}</h3>
                    <div style="display: flex;align-items: center;gap: 8px;flex: 1;min-width: 0;justify-content: flex-end;">
                        <s-text-field v-model="targetGroup" id="batch-group-input"
                            :placeholder="$t('editDialog.batch-group-placeholder')"
                            style="position: static;width: 180px;min-width: 120px;height: 40px;flex: 0 1 180px;">
                        </s-text-field>
                        <s-button type="text" id="batch-group-clear" class="OO-button font-hongmeng"
                            style="position: static;width: auto;min-width: 0;height: 40px;flex: none;"
                            @click="handleBatchClearGroupButtonClicked">
                            <p>{{ $t('editDialog.batch-clear-group') }}</p>
                        </s-button>
                        <s-icon-button type="filled" class="OO-icon-button" id="batch-group-apply"
                            @click="handleBatchSetGroupButtonClicked">
                            <s-icon type="add"></s-icon>
                        </s-icon-button>
                    </div>
                </div>
            </div>

            <!-- Nút Refresh dạng dài có chữ, giống nút Open Folder ở khung
                 chi tiết (Đạt dặn 20/11): s-button + icon ở đầu + chữ. -->
            <s-button @click="handleRefreshButtonClicked" id="refresh-button" class="OO-button font-hongmeng" :disabled="loadingMods">
                <s-icon slot="start">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960">
                        <path
                            d="M480-160q-134 0-227-93t-93-227q0-134 93-227t227-93q69 0 132 28.5T720-690v-110h80v280H520v-80h168q-32-56-87.5-88T480-720q-100 0-170 70t-70 170q0 100 70 170t170 70q77 0 139-44t87-116h84q-28 106-114 173t-196 67Z">
                        </path>
                    </svg>
                </s-icon>
                <p>{{ $t('buttons.refresh') }}</p>
            </s-button>

            <!-- Nút hoàn tác lựa chọn kiểu Ctrl+Z (Đạt dặn 21/11), đặt
                 trong nhóm nút đầu trái thanh dưới (1.5.26), cùng kiểu
                 nút dài có chữ như nút Refresh. Mờ đi khi hết lịch sử
                 hoặc đang áp dụng. -->
            <s-button @click="handleUndoButtonClicked" id="undo-button" :disabled="!canUndoSelection || applying"
                class="OO-button font-hongmeng">
                <s-icon slot="start">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                        <path
                            d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z">
                        </path>
                    </svg>
                </s-icon>
                <p>{{ $t('buttons.undo') }}</p>
            </s-button>

            <!-- Bảng tùy chọn hiển thị (1.5.26): nút Dọc/Ngang, công tắc
                 gọn, zoom, ảnh gốc gom vào 1 bảng mở ngang; nút mở bảng
                 nằm bên phải nút Undo. Bấm nút thì mở/đóng, bấm ra ngoài
                 thì đóng. Bảng nằm GỌN TRONG hàng thanh dưới, thu/phóng
                 theo chiều ngang từ nút mở bảng (Đạt sửa 23/11: không
                 trồi lên che khung thẻ mod như bản đầu). -->
            <div class="view-panel-anchor" ref="viewPanelAnchorRef">
                <s-tooltip>
                    <s-icon-button id="view-panel-trigger" slot="trigger" class="OO-button"
                        style="border: 5px solid var(--s-color-surface-container-high);transform: scale(1);"
                        @click="handleViewPanelTriggerClicked">
                        <s-icon>
                            <svg viewBox="0 0 24 24">
                                <path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" />
                            </svg>
                        </s-icon>
                    </s-icon-button>
                    <p> {{ $t('buttons.viewOptions') }} </p>
                </s-tooltip>
                <div class="view-panel" :class="{ open: viewPanelOpen, 'no-transition': viewPanelNoTransition }">
                    <!-- Viên con nhộng chuyển kiểu thẻ: Dọc / Ngang, trong
                         bảng tùy chọn hiển thị (1.5.26). -->
                    <!-- Nút Dọc/Ngang dùng thẳng component nút Mod/Help/Setting
                         (sectionSelector), chỉ có 2 mục thay vì 3 (Đạt dặn 21/11):
                         viên vàng + kiểu trượt y hệt nút Mod. -->
                    <sectionSelector id="layout-capsule" :sections="layoutSections" :modelValue="cardLayout" :compact="true"
                        @update:modelValue="handleLayoutClicked" />
                    <s-tooltip>
                        <s-switch class="OO-color-gradient-word" v-model="compactMode" @change="handleCompactButtonClicked"
                            slot="trigger" />
                        <p> {{ $t('buttons.compactMode') }} </p>
                    </s-tooltip>
                    <s-tooltip>
                        <s-icon-button @click="handleZoomOutClicked" slot="trigger" class="OO-button"
                            :disabled="!canZoomOut" style="color: var(--s-color-on-surface);">
                            <s-icon>
                                <svg viewBox="0 0 24 24">
                                    <path d="M19 13H5v-2h14v2z" />
                                </svg>
                            </s-icon>
                        </s-icon-button>
                        <p> {{ $t('buttons.zoomOut') }} </p>
                    </s-tooltip>
                    <span class="zoom-label">{{ zoomPercent }}%</span>
                    <s-tooltip>
                        <s-icon-button @click="handleZoomInClicked" slot="trigger" class="OO-button"
                            :disabled="!canZoomIn"
                            style="color: var(--s-color-on-surface);">
                            <s-icon>
                                <svg viewBox="0 0 24 24">
                                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                                </svg>
                            </s-icon>
                        </s-icon-button>
                        <p> {{ $t('buttons.zoomIn') }} </p>
                    </s-tooltip>
                    <!-- Nút chuyển đổi ảnh gốc / ảnh thu nhỏ (Đạt dặn 20/11): bên
                         phải nút +, nút tròn như nút zoom; đang hiện ảnh gốc thì
                         nền vàng như nút kiểu thẻ đang chọn. -->
                    <s-tooltip>
                        <button id="full-image-button" class="full-image-button" :class="{ active: cardFullImage }"
                            @click="handleFullImageClicked" slot="trigger">
                            <svg viewBox="0 0 24 24">
                                <path
                                    d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
                            </svg>
                        </button>
                        <p> {{ $t('buttons.fullImage') }} </p>
                    </s-tooltip>
                </div>
            </div>
        </div>
        <div class="bottom-center">
            <!-- Dòng thống kê HIỆN LUÔN, kể cả khi bảng nổi đang mở
                 (Đạt dặn 23/11: mở bảng mà số liệu biến mất là lỗi).
                 Bảng mở thì thanh dưới chỉ còn ~112px ở màn 1280 nên
                 dòng đầy đủ bị cắt dở ("46 mods · 0 en...") — lúc đó
                 hiện dạng rút gọn (tổng + đang bật, vừa ~100px cả khi
                 kho ~500 mod), rê chuột vào vẫn thấy dòng đầy đủ.
                 Đóng bảng thì dòng đầy đủ trở lại. (1.5.29) -->
            <span class="mod-stats" :title="statsLine">{{ statsLine }}</span>
        </div>
        <div class="bottom-right">
            <!-- <s-button @click="handleApplyButtonClicked" /> -->
            <!-- Tiến độ tải mod lúc mở app (1.5.26) hiện đúng chỗ này —
                 cùng khung với tiến độ Apply: đang áp thì hiện tiến độ
                 áp, đang tải thì hiện tiến độ tải. -->
            <div v-if="applying || loadingMods" class="apply-progress">
                <div class="apply-progress-text">{{ progressText }}</div>
                <div class="apply-progress-bar">
                    <div class="apply-progress-fill" :style="{ width: progressPercent + '%' }"></div>
                </div>
            </div>
            <s-button @click="handleApplyButtonClicked" id="apply-button" :disabled="applying"
                :class="{ 'has-unapplied': hasUnappliedChanges && !applying }" :title="applyButtonTitle"
                class="OO-color-gradient font-hongmeng OO-button" style="color: var(--s-color-surface);">
                {{ $t('buttons.apply') }}
            </s-button>
        </div>
    </div>


    <!-- TC16: hộp xác nhận đặt nhân vật hàng loạt -->
    <dialogTemplate id="dialog-confirm-batch-character" type="block">
        <template v-slot:content>
            <h1 style="z-index: 1;">{{ $t('batchCharacter.title') }}</h1>
            <p style="z-index: 1; text-align: center;">{{ $t('batchCharacter.message', { count: batchConfirmCount, name: batchConfirmName }) }}</p>
        </template>
        <template v-slot:action>
            <s-button slot="action" type="text" id="dialog-cancel" class="OO-button font-hongmeng" style="margin-left: 20px;
    margin-right: 20px;">
                <p>{{ $t('buttons.cancel') }}</p>
            </s-button>
            <s-button slot="action" type="text" id="batch-character-confirm" @click="runBatchSetCharacter"
                class="OO-button font-hongmeng OO-color-gradient" style="color: var(--s-color-dark-surface);margin-left: 20px;
    margin-right: 20px;">
                <p>{{ $t('buttons.confirm') }}</p>
            </s-button>
        </template>
    </dialogTemplate>

    <!-- hộp xác nhận đặt tag hàng loạt (giống hộp nhân vật ở trên) -->
    <dialogTemplate id="dialog-confirm-batch-tag" type="block">
        <template v-slot:content>
            <h1 style="z-index: 1;">{{ $t('batchTag.title') }}</h1>
            <p style="z-index: 1; text-align: center;">{{ $t('batchTag.message', { count: batchTagConfirmCount, name: batchTagConfirmName }) }}</p>
        </template>
        <template v-slot:action>
            <s-button slot="action" type="text" id="dialog-cancel" class="OO-button font-hongmeng" style="margin-left: 20px;
    margin-right: 20px;">
                <p>{{ $t('buttons.cancel') }}</p>
            </s-button>
            <s-button slot="action" type="text" id="batch-tag-confirm" @click="runBatchSetTag"
                class="OO-button font-hongmeng OO-color-gradient" style="color: var(--s-color-dark-surface);margin-left: 20px;
    margin-right: 20px;">
                <p>{{ $t('buttons.confirm') }}</p>
            </s-button>
        </template>
    </dialogTemplate>

    <!-- hộp xác nhận đặt nhóm hàng loạt (giống hộp tag ở trên) -->
    <dialogTemplate id="dialog-confirm-batch-group" type="block">
        <template v-slot:content>
            <h1 style="z-index: 1;">{{ $t('batchGroup.title') }}</h1>
            <p style="z-index: 1; text-align: center;">{{ batchGroupConfirmClear
                ? $t('batchGroup.messageClear', { count: batchGroupConfirmCount })
                : $t('batchGroup.message', { count: batchGroupConfirmCount, name: batchGroupConfirmName }) }}</p>
            <p v-if="batchGroupConfirmSkipped > 0" style="z-index: 1; text-align: center;">{{ $t('batchGroup.messageSkipped', { skipped: batchGroupConfirmSkipped }) }}</p>
        </template>
        <template v-slot:action>
            <s-button slot="action" type="text" id="dialog-cancel" class="OO-button font-hongmeng" style="margin-left: 20px;
    margin-right: 20px;">
                <p>{{ $t('buttons.cancel') }}</p>
            </s-button>
            <s-button slot="action" type="text" id="batch-group-confirm" @click="runBatchSetGroup"
                class="OO-button font-hongmeng OO-color-gradient" style="color: var(--s-color-dark-surface);margin-left: 20px;
    margin-right: 20px;">
                <p>{{ $t('buttons.confirm') }}</p>
            </s-button>
        </template>
    </dialogTemplate>

    <svg width="0" height="0">
        <defs>
            <clipPath id="svgCircle">
                <circle cx="100" cy="100" r="100" />
            </clipPath>
        </defs>
    </svg>
</template>

<script setup>
import modCardManager from '../components/modCardManager.vue';
import characterList from '../components/characterList.vue';
import leftMenu from '../components/leftMenu.vue';
import modInfo from '../components/modInfo.vue';
import chipRadioBar from '../components/chipRadioBar.vue';
import sectionSelector from '../components/sectionSelector.vue';
import { ref, onMounted, onUnmounted, useTemplateRef, watch, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import dialogTemplate from '../dialogs/dialogTemplate.vue';
import IManager from '../../electron/IManager';
import { g_temp_vue, g_config_vue, g_data_vue } from '../../electron/IManager';
import fsProxy from '../../electron/fsProxy';
const iManager = new IManager();
import { EventSystem, EventType } from '../../helper/EventSystem';
import { SnackType, t_snack, snack } from '../../helper/SnackHelper';
import { selectedModIdSet, batchSelectedModIdSet, undoSelection, canUndoSelection, getModTag } from '../../helper/SelectedMods';
import { canonicalGroupName, groupNamesForCharacter, isGroupableTag } from '../../helper/ModGroup';
import { MOD_TAGS, isValidTag } from '../../helper/ModTag';
import { computeFillLayout, fillWidthForColumns, rangeCheckedWidth, LAYOUT_BASE, ZOOM_RANGE } from '../components/modWindowing.js';
import { DialogHelper, DialogID } from '../../helper/DialogHelper';
import { checkConflicts } from '../../helper/ConflictCheck';

const displayModRef = g_temp_vue.currentMod;

//-============================== 事件处理 ==============================

function handlePresetManageButtonClicked() {
    console.log('preset manage button clicked');
    fsProxy.openDir(iManager.config.presetPath);
    iManager.showDialog('dialog-need-refresh');
}

function handlePresetAddButtonClicked() {
    console.log('preset add button clicked');
    // const addPresetDialog = document.getElementById('add-preset-dialog');
    // addPresetDialog.show();
    iManager.showDialog('add-preset-dialog');
}

function handlePresetDeleteButtonClicked() {
    console.log('preset delete button clicked');
    // Preset Mặc định không có file riêng nên không xóa được: bấm vào
    // thì chỉ báo cho biết, không mở hộp xác nhận.
    if (currentPreset.value === 'default') {
        iManager.snack(t('deletePresetDialog.cannotDeleteDefault'), 'error');
        return;
    }
    iManager.showDialog('dialog-confirm-delete-preset');
}

function handleRefreshButtonClicked() {
    // Làm mới danh sách mod mà không tải lại cả cửa sổ. Đang tải thì
    // không nhận thêm lần bấm (nút cũng đã mờ đi nhờ :disabled) — tránh
    // 2 lần tải chồng nhau làm hỏng danh sách (1.5.29).
    if (loadingMods.value) return;
    iManager.refreshModList();
}

const { t } = useI18n();

const targetCharacter = ref('');
// TC16: dữ liệu cho hộp xác nhận đặt nhân vật hàng loạt.
const batchConfirmCount = ref(0);
const batchConfirmName = ref('');
const batchConfirmIds = ref([]);
function handleBatchSetCharacterButtonClicked(){
    console.log('batch set character button clicked', targetCharacter.value);
    // TC16: cắt khoảng trắng thừa — tên toàn khoảng trắng trước đây vẫn qua
    // được kiểm tra rỗng.
    const newCharacter = targetCharacter.value.trim();
    // Thao tác hàng loạt chạy trên tập chọn xanh biển (Ctrl+bấm),
    // không dùng tập chọn vàng (để Áp Dụng).
    const ModIds = batchSelectedModIds();

    if (!newCharacter) {
        t_snack({
            vi: 'Hãy nhập tên nhân vật',
            en: 'Please enter the character name',
        },SnackType.error);
        console.error('targetCharacter is empty');
        return;
    }
    if (ModIds.length == 0) {
        t_snack({
            vi: 'Giữ Ctrl rồi bấm thẻ để chọn mod làm hàng loạt trước đã',
            en: 'Hold Ctrl and click cards to pick mods for batch first',
        },SnackType.error);
        console.error('batchSelectedModIds is empty');
        return;
    }
    // TC16: hỏi xác nhận (ghi số mod + tên mới) trước khi ghi đè hàng loạt.
    batchConfirmCount.value = ModIds.length;
    batchConfirmName.value = newCharacter;
    batchConfirmIds.value = ModIds;
    iManager.showDialog('dialog-confirm-batch-character');
}

// TC16: chạy tuần tự, bắt lỗi từng mod, báo kết quả cuối. Trước đây dùng
// forEach(async ...) không await/không try/catch nên lỗi từng mod bị nuốt
// im và không có thông báo nào khi xong.
async function runBatchSetCharacter(){
    const newCharacter = batchConfirmName.value;
    const ModIds = batchConfirmIds.value;
    const failedMods = [];
    let changedCount = 0;
    for (const modId of ModIds) {
        try {
            const ModData = await iManager.getModInfoById(modId);
            if (ModData) {
                ModData.character = newCharacter;
                await ModData.saveModInfo();
                ModData.triggerChanged();
                changedCount++;
            } else {
                failedMods.push(modId);
            }
        } catch (error) {
            console.error('batch set character: failed to save mod', modId, error);
            failedMods.push(modId);
        }
    }
    if (failedMods.length > 0) {
        const names = failedMods.slice(0, 5).join(', ') + (failedMods.length > 5 ? ', …' : '');
        snack(t('batchCharacter.doneWithFailures', { ok: changedCount, fail: failedMods.length, names }), 'error');
    } else {
        snack(t('batchCharacter.done', { count: changedCount }), 'success');
    }
}

//-==================== Đặt tag hàng loạt ====================//
// Giống đặt nhân vật hàng loạt (TC16): chọn tag rồi bấm +, hỏi xác nhận
// (ghi số mod + tên tag) rồi ghi vào từng mod đã chọn. Dùng để gắn tag
// lại cho nhiều mod cũ cùng lúc (vd các mod skin trước đây chưa có
// tiền tố nên tự gắn tag Character).
const batchTag = ref('character');
const batchTagItems = MOD_TAGS;
const translatedBatchTags = computed(() => MOD_TAGS.map(tag => t(`modTag.${tag}`)));
const batchTagBarRef = useTemplateRef('batchTagBarRef');
const batchPanelRef = useTemplateRef('batchPanelRef');
// Mở/đóng bảng thao tác hàng loạt (popover gốc trình duyệt): bấm nút
// thì đảo trạng thái, bấm ra ngoài hoặc Esc trình duyệt tự đóng.
function markBatchClosed(event) {
    if (event.newState === 'closed') event.target._closedAt = Date.now();
}
function toggleBatchPanel() {
    const panel = batchPanelRef.value;
    if (!panel) return;
    if (panel.matches(':popover-open')) {
        panel.hidePopover();
    } else if (Date.now() - (panel._closedAt || 0) > 300) {
        // Chặn mở lại ngay sau khi trình duyệt tự đóng lúc nhấn chuột
        // xuống nút (bấm ra ngoài) — bấm nút lúc đang mở là để đóng.
        panel.showPopover();
        syncBatchTagBar();
    }
}
const batchTagConfirmCount = ref(0);
const batchTagConfirmName = ref('');
const batchTagConfirmIds = ref([]);
function handleBatchTagChange(tag) {
    if (isValidTag(tag)) batchTag.value = tag;
}
// Đồng bộ thanh vàng khi mở bảng thao tác hàng loạt: lúc bảng đóng, chip
// đo được 0 nên thanh lệch — đo lại sau 2 khung hình (giống bảng lọc).
function syncBatchTagBar() {
    requestAnimationFrame(() => requestAnimationFrame(() => {
        if (batchTagBarRef.value) batchTagBarRef.value.selectItemByName(batchTag.value);
    }));
}
function handleBatchSetTagButtonClicked() {
    // Thao tác hàng loạt chạy trên tập chọn xanh biển (Ctrl+bấm),
    // không dùng tập chọn vàng (để Áp Dụng).
    const ModIds = batchSelectedModIds();
    if (ModIds.length == 0) {
        t_snack({
            vi: 'Giữ Ctrl rồi bấm thẻ để chọn mod làm hàng loạt trước đã',
            en: 'Hold Ctrl and click cards to pick mods for batch first',
        }, SnackType.error);
        console.error('batchSelectedModIds is empty');
        return;
    }
    batchTagConfirmCount.value = ModIds.length;
    batchTagConfirmName.value = t(`modTag.${batchTag.value}`);
    batchTagConfirmIds.value = ModIds;
    iManager.showDialog('dialog-confirm-batch-tag');
}
async function runBatchSetTag() {
    const newTag = batchTag.value;
    const ModIds = batchTagConfirmIds.value;
    const failedMods = [];
    let changedCount = 0;
    for (const modId of ModIds) {
        try {
            const ModData = await iManager.getModInfoById(modId);
            if (ModData) {
                ModData.tag = newTag;
                await ModData.saveModInfo();
                ModData.triggerChanged();
                changedCount++;
            } else {
                failedMods.push(modId);
            }
        } catch (error) {
            console.error('batch set tag: failed to save mod', modId, error);
            failedMods.push(modId);
        }
    }
    if (failedMods.length > 0) {
        const names = failedMods.slice(0, 5).join(', ') + (failedMods.length > 5 ? ', …' : '');
        snack(t('batchTag.doneWithFailures', { ok: changedCount, fail: failedMods.length, names }), 'error');
    } else {
        snack(t('batchTag.done', { count: changedCount }), 'success');
    }
}

//-==================== Đặt nhóm hàng loạt ====================//
// Nhóm tự đặt tên (SFW/NSFW/Bikini — 15/12/2026), giống đặt tag hàng
// loạt: gõ tên rồi bấm +, hỏi xác nhận rồi ghi vào từng mod. Chỉ mod
// tag Character/Skin bị đổi; mod tag khác giữ nguyên (kể cả tên nhóm
// đã lưu). Bỏ nhóm = đặt tên nhóm thành rỗng.
const targetGroup = ref('');
const batchGroupConfirmCount = ref(0);
const batchGroupConfirmName = ref('');
const batchGroupConfirmIds = ref([]);
const batchGroupConfirmSkipped = ref(0);
const batchGroupConfirmClear = ref(false);
// Mỗi nhân vật một bộ tên nhóm riêng (Đạt chốt 31/12/2026): chuẩn hóa
// cách viết tên nhóm theo bộ tên của nhân vật của từng mod, không
// tính chung mọi nhân vật.
function knownGroupNamesFor(character) {
    return groupNamesForCharacter(iManager.data.modList, character);
}
function handleBatchSetGroupButtonClicked() {
    openBatchGroupConfirm(false);
}
function handleBatchClearGroupButtonClicked() {
    openBatchGroupConfirm(true);
}
function openBatchGroupConfirm(clear) {
    const ModIds = batchSelectedModIds();
    if (ModIds.length == 0) {
        t_snack({
            vi: 'Giữ Ctrl rồi bấm thẻ để chọn mod làm hàng loạt trước đã',
            en: 'Hold Ctrl and click cards to pick mods for batch first',
        }, SnackType.error);
        return;
    }
    const byId = new Map((iManager.data.modList || []).map(mod => [mod.id, mod]));
    const eligibleIds = ModIds.filter(id => {
        const mod = byId.get(id);
        return mod && isGroupableTag(getModTag(mod));
    });
    if (eligibleIds.length == 0) {
        t_snack({
            vi: 'Chỉ mod tag Nhân vật hoặc Skin mới xếp nhóm được',
            en: 'Only Character or Skin mods can be grouped',
        }, SnackType.error);
        return;
    }
    // Chỉ cắt khoảng trắng thừa ở đây; cách viết chuẩn (trùng
    // hoa/thường với tên đã có) tính riêng theo nhân vật của từng
    // mod lúc ghi thật trong runBatchSetGroup.
    const name = clear ? '' : canonicalGroupName(targetGroup.value, []);
    if (!clear && !name) {
        t_snack({
            vi: 'Hãy nhập tên nhóm',
            en: 'Please enter the group name',
        }, SnackType.error);
        return;
    }
    batchGroupConfirmCount.value = eligibleIds.length;
    batchGroupConfirmName.value = name;
    batchGroupConfirmIds.value = eligibleIds;
    batchGroupConfirmSkipped.value = ModIds.length - eligibleIds.length;
    batchGroupConfirmClear.value = clear;
    iManager.showDialog('dialog-confirm-batch-group');
}
async function runBatchSetGroup() {
    const name = batchGroupConfirmClear.value ? '' : batchGroupConfirmName.value;
    const ModIds = batchGroupConfirmIds.value;
    const failedMods = [];
    let changedCount = 0;
    for (const modId of ModIds) {
        try {
            const ModData = await iManager.getModInfoById(modId);
            if (ModData) {
                ModData.group = name
                    ? canonicalGroupName(name, knownGroupNamesFor(ModData.character))
                    : '';
                await ModData.saveModInfo();
                ModData.triggerChanged();
                changedCount++;
            } else {
                failedMods.push(modId);
            }
        } catch (error) {
            console.error('batch set group: failed to save mod', modId, error);
            failedMods.push(modId);
        }
    }
    if (failedMods.length > 0) {
        const names = failedMods.slice(0, 5).join(', ') + (failedMods.length > 5 ? ', …' : '');
        snack(t('batchGroup.doneWithFailures', { ok: changedCount, fail: failedMods.length, names }), 'error');
    } else if (batchGroupConfirmClear.value) {
        snack(t('batchGroup.doneClear', { count: changedCount }), 'success');
    } else {
        snack(t('batchGroup.done', { count: changedCount }), 'success');
    }
}

//-============================== Compact Mode ==============================
//#region Compact Mode
const compactMode = ref(false);

function handleCompactButtonClicked() {
    console.log('compact button clicked');
    compactMode.value = !compactMode.value;
    //切换compactMode
    return;
}
//#endregion

//-============================== Phóng to ==============================
//#region Zoom
// Kiểu thẻ + phóng to (chiều rộng thẻ, px). Dọc: 100–350, 250 là cỡ
// gốc = 100% (thẻ 250×350 như cũ). Ngang: 200–450, 350 là cỡ gốc = 100%
// (thẻ 350×280), NHƯNG mặc định mở ở 86% = 301px (Đạt dặn 20/11).
// Mỗi kiểu nhớ rộng riêng của nó (cardWidthVertical/cardWidthHorizontal):
// đổi qua lại thì về đúng tỉ lệ đã lưu thay vì về 100%.
// Đọc qua g_config_vue (ref phản ứng): lúc mở app, loadConfig ghi giá trị
// đã lưu vào đây, khung lưới tự cập nhật theo. Ghi thì đi qua Proxy
// iManager.config để _config + ref cùng đổi (ghi thẳng vào ref thì file
// config không đổi theo).
const cardLayout = g_config_vue.cardLayout;
// 2 mục của nút Dọc/Ngang (component sectionSelector dùng chung với nút
// Mod/Help/Setting; khai 1 lần để watcher của component không chạy lại
// mỗi lần vẽ).
const layoutSections = ['vertical', 'horizontal'];
const cardWidth = g_config_vue.cardWidth;

// Phóng to theo CỘT (Đạt dặn 20/11): nấc rộng cũ (301 → 350 → 400...)
// hay cho cùng 1 rộng thật vì thẻ tự kéo lấp đầy hàng — bấm 1 lần
// không thấy gì, phải bấm 2 lần mới đổi. Giờ mỗi lần bấm +/− là đổi
// đúng 1 cột: + bớt 1 cột (thẻ to ra), − thêm 1 cột (thẻ nhỏ lại).
// Rộng danh nghĩa lưu trong config là rộng lấp đầy đúng số cột đó.
// Nhãn % hiện rộng THẬT so với cỡ gốc 100% (rộng thật / 250 hay 350),
// không phải số danh nghĩa nữa.
// Rộng khung đo trực tiếp từ DOM (#mod-container nằm trong
// modCardManager nhưng cùng 1 trang nên đo được từ đây) + theo dõi
// bằng ResizeObserver để đổi cỡ cửa sổ là số cột/% cập nhật theo.
const gridContainerWidth = ref(0);
// Rộng thanh lăn dọc của khung lưới (Sober: 6px khi danh sách dài tới
// mức phải lăn, 0 khi mod ít không cần lăn). Đo trực tiếp từ khung lăn,
// không ghi cứng số.
const gridScrollbarWidth = ref(0);
let gridResizeObserver = null;
function measureGridWidth() {
    const el = document.querySelector('#mod-container');
    if (el) gridContainerWidth.value = el.clientWidth;
    const sv = el ? el.closest('s-scroll-view') : null;
    gridScrollbarWidth.value = sv ? sv.offsetWidth - sv.clientWidth : 0;
}
// Rộng dùng để KIỂM GIỚI HẠN zoom (+/− được hay không): rộng khung
// CỘNG lại phần thanh lăn đã chiếm — tức rộng khung như khi không có
// thanh lăn. Vì sao: thanh lăn chỉ hiện khi mod nhiều, làm khung hẹp
// đi 6px; kiểm giới hạn bằng rộng thật thì mức zoom tối đa lại phụ
// thuộc số mod (đo 22/11 ở 1920×1080, thẻ Ngang: 6 mod thì khung
// 1378px, nút + mờ ở 96% vì (1378−24)/3 = 451,33 > 450; 48 mod thì
// khung còn 1372px, nút + mở, zoom lên được 128%). Dùng rộng này thì
// mức zoom tối đa chỉ còn phụ thuộc cỡ cửa sổ, không phụ thuộc số mod.
// Lưu ý: chỉ phép KIỂM dùng rộng này; lưới lấp đầy + nhãn % vẫn dùng
// rộng thật (thẻ phải lấp đúng khoảng trống thật trên màn hình).
const zoomLimitWidth = computed(() => gridContainerWidth.value + gridScrollbarWidth.value);
const nominalCardWidth = computed(() => rangeCheckedWidth(cardWidth.value, cardLayout.value));
const fillLayout = computed(() => computeFillLayout(gridContainerWidth.value, nominalCardWidth.value, cardLayout.value));
const zoomPercent = computed(() => Math.round(fillLayout.value.width / LAYOUT_BASE[cardLayout.value] * 100));
const zoomColumns = computed(() => fillLayout.value.columns);
// Bấm + được khi bớt 1 cột mà thẻ vẫn trong khoảng cho phép (không
// vượt rộng tối đa); bấm − được khi thêm 1 cột mà thẻ vẫn không nhỏ
// hơn rộng tối thiểu. Chưa đo được khung thì cả 2 đều tắt.
const canZoomIn = computed(() => {
    const n = zoomColumns.value;
    if (n <= 1) return false;
    return fillWidthForColumns(zoomLimitWidth.value, n - 1) <= ZOOM_RANGE[cardLayout.value][1];
});
const canZoomOut = computed(() => {
    const n = zoomColumns.value;
    return fillWidthForColumns(zoomLimitWidth.value, n + 1) >= ZOOM_RANGE[cardLayout.value][0];
});

// Ghi config dồn: bấm +/− lia lịa thì chờ 300ms sau lần bấm cuối mới ghi
// 1 lần (giống cách ghi preset dồn).
let saveViewTimer = null;
function saveViewSettings() {
    if (saveViewTimer) clearTimeout(saveViewTimer);
    saveViewTimer = setTimeout(() => {
        saveViewTimer = null;
        iManager.saveConfig();
    }, 300);
}

// Rộng đã lưu của 1 kiểu (đọc/ghi qua Proxy để _config + file cùng đổi).
function getLayoutWidth(layout) {
    return layout === 'vertical' ? iManager.config.cardWidthVertical : iManager.config.cardWidthHorizontal;
}
function setLayoutWidth(layout, width) {
    if (layout === 'vertical') iManager.config.cardWidthVertical = width;
    else iManager.config.cardWidthHorizontal = width;
}

function handleZoomOutClicked() {
    // Thêm đúng 1 cột: rộng danh nghĩa mới là rộng lấp đầy số cột mới
    // (lưới tự tính ra đúng số cột đó — xem computeFillLayout).
    // Trí nhớ của kiểu đang dùng đổi theo.
    if (!canZoomOut.value) return;
    const w = fillWidthForColumns(gridContainerWidth.value, zoomColumns.value + 1);
    iManager.config.cardWidth = w;
    setLayoutWidth(cardLayout.value, w);
    saveViewSettings();
}

function handleZoomInClicked() {
    // Bớt đúng 1 cột: rộng danh nghĩa mới là rộng lấp đầy số cột mới.
    if (!canZoomIn.value) return;
    const w = fillWidthForColumns(gridContainerWidth.value, zoomColumns.value - 1);
    iManager.config.cardWidth = w;
    setLayoutWidth(cardLayout.value, w);
    saveViewSettings();
}

// Đổi kiểu thẻ (viên con nhộng đầu trái thanh dưới): lưu rộng kiểu cũ
// trước khi đổi, rồi lấy rộng đã lưu của kiểu mới — mỗi kiểu nhớ tỉ lệ
// riêng (Đạt dặn 20/11), không về 100% như trước nữa.
function handleLayoutClicked(layout) {
    if (layout === cardLayout.value) return;
    setLayoutWidth(cardLayout.value, cardWidth.value);
    iManager.config.cardLayout = layout;
    iManager.config.cardWidth = getLayoutWidth(layout);
    saveViewSettings();
}

// Ảnh gốc / ảnh thu nhỏ trên thẻ (nút bên phải + — Đạt dặn 20/11):
// bật thì thẻ hiện ảnh gốc đầy đủ như khung phải, tắt thì về ảnh thu
// nhỏ 250px. Lưu vào config nên tắt app mở lại vẫn nhớ.
const cardFullImage = g_config_vue.cardFullImage;
function handleFullImageClicked() {
    iManager.config.cardFullImage = !cardFullImage.value;
    saveViewSettings();
}
//#endregion

//-============================= bảng tùy chọn hiển thị ==============================
// Bảng mở ngang chứa 4 nút xem thẻ (Dọc/Ngang, công tắc gọn, zoom,
// ảnh gốc) — nút mở bảng nằm bên phải nút Undo (1.5.26). Bấm nút thì
// mở/đóng; bấm ra ngoài thì đóng (bộ nghe click ở document, đăng ký
// trong onMounted). Bảng nằm TRONG LUỒNG hàng thanh dưới, ngay sau nút
// mở bảng: đóng thì co về rộng 0 (max-width + opacity), mở thì dài
// sang phải — không trồi lên chạm khung thẻ mod (Đạt sửa 23/11). Viên
// vàng của nút Dọc/Ngang tính bằng % thuần CSS nên lúc bảng đang co
// (max-width 0) vẫn trượt đúng khi mở, không cần đo lại như chipRadioBar.
const viewPanelOpen = ref(false);
// Đóng tức thì (không hiệu ứng trượt) khi dòng tiến độ hiện — xem
// watcher ở dưới.
const viewPanelNoTransition = ref(false);
const viewPanelAnchorRef = useTemplateRef('viewPanelAnchorRef');
function handleViewPanelTriggerClicked() {
    // Đang tải mod / đang Apply thì dòng tiến độ đang chiếm khoảng
    // giữa thanh dưới — không mở bảng để khỏi che dòng tiến độ.
    if (applying.value || loadingMods.value) return;
    // Mở/đóng bằng nút thì luôn có hiệu ứng (lần đóng do tiến độ tắt
    // hiệu ứng để biến mất ngay — bật lại ở đây).
    viewPanelNoTransition.value = false;
    viewPanelOpen.value = !viewPanelOpen.value;
}
function handleDocumentClickForViewPanel(event) {
    if (!viewPanelOpen.value) return;
    const anchor = viewPanelAnchorRef.value;
    if (anchor && !anchor.contains(event.target)) viewPanelOpen.value = false;
}

//-============================= thống kê kho mod ==============================
// Dòng thống kê ở giữa thanh dưới (chỗ cũ, Đạt dặn 23/11 để lại chỗ cũ
// sau khi thử dời lên hàng trên ở 1.5.26-test1): tổng số mod, số mod
// đang bật, số nhân vật. modList không phải reactive (chỉ bắn sự kiện
// modListChanged khi gán lại) nên đọc lại mỗi khi có sự kiện
// modListChanged / modInfoChanged (đổi nhân vật của mod cũng đổi số nhân
// vật); số mod đang bật đọc thẳng từ selectedModIdSet (reactive) nên tự
// cập nhật khi bấm chọn/bỏ chọn. "Unknown" không phải nhân vật nên không
// tính. Lọc "chỉ mod nghi hỏng" đang bật thì cả 3 số đều theo mod nghi
// hỏng (Đạt dặn 23/11).
const statsTotal = ref(0);
const statsCharacters = ref(0);
const refreshStats = () => {
    let list = iManager.data.modList || [];
    if (g_config_vue.showOnlySuspected.value) {
        const ids = g_config_vue.fixerSuspectIds.value;
        if (Array.isArray(ids)) {
            const suspectSet = new Set(ids);
            list = list.filter(mod => suspectSet.has(mod.id));
        }
    }
    statsTotal.value = list.length;
    const characters = new Set(list.map(mod => (mod.character || '').trim()).filter(c => c && c !== 'Unknown'));
    statsCharacters.value = characters.size;
};
// Số mod đang bật trong dòng thống kê: lọc nghi hỏng bật thì chỉ đếm
// mod đang bật nằm trong danh sách nghi hỏng.
const statsEnabled = computed(() => {
    if (!g_config_vue.showOnlySuspected.value) return selectedModIdSet.size;
    const ids = g_config_vue.fixerSuspectIds.value;
    if (!Array.isArray(ids)) return selectedModIdSet.size;
    const suspectSet = new Set(ids);
    let n = 0;
    for (const id of selectedModIdSet) if (suspectSet.has(id)) n++;
    return n;
});
// Dòng thống kê: luôn hiện dạng đầy đủ (1.5.30 test2, Đạt dặn 24/11:
// cứ để nguyên chữ, không đổi ngắn/dài khi mở bảng). Dạng rút gọn
// (1.5.29) đã bỏ: hồi đó bảng trượt nằm trong luồng nên mở ra làm
// khung giữa co còn ~112px, dòng đầy đủ bị cắt dở; giờ bảng là lớp
// nổi không đẩy bố cục nữa nên không cần rút gọn.
const statsLine = computed(() => t('stats.line', { total: statsTotal.value, enabled: statsEnabled.value, characters: statsCharacters.value }));

onMounted(() => {
    refreshStats();
    refreshApplied();
    EventSystem.on(EventType.modListChanged, refreshStats);
    EventSystem.on(EventType.modListChanged, refreshApplied);
    EventSystem.on(EventType.modInfoChanged, refreshStats);
    // Lọc nghi hỏng đổi (bật/tắt, quét lại) thì tính lại thống kê.
    watch(() => [g_config_vue.showOnlySuspected.value, g_config_vue.fixerSuspectIds.value], refreshStats);
    // Tiến độ tải mod lúc mở app / làm mới (1.5.26): ModLoader bắn sự
    // kiện sau mỗi khối 10 mod.
    EventSystem.on(EventType.loadModsProgress, handleLoadModsProgress);
    // Bấm ra ngoài bảng tùy chọn hiển thị thì đóng bảng.
    document.addEventListener('click', handleDocumentClickForViewPanel);
    // Đo rộng khung lưới ngay + theo dõi khi đổi cỡ (để tính số cột,
    // nhãn % thật và nút +/− theo cột).
    measureGridWidth();
    if (typeof ResizeObserver !== 'undefined') {
        gridResizeObserver = new ResizeObserver(measureGridWidth);
        const el = document.querySelector('#mod-container');
        if (el) gridResizeObserver.observe(el);
    }
});

//-============================= presets ==============================
//#region presets
// const presets = ref([]);
const language = g_config_vue.language;
const presets = computed(() => {
    return ['default', ...g_data_vue.presetList.value];
});
const translatedPresets = computed(() => {
    // 根据语言翻译 default
    //debug
    console.log('presets changed', language.value);
    if (language.value === 'vi') {
        return ['Mặc định', ...g_data_vue.presetList.value];
    } else {
        return ['default', ...g_data_vue.presetList.value];
    }
});

// 这里只做显示切换，真正的功能通过 eventsystem.on('currentPresetChanged') 来实现
const currentPreset = g_temp_vue.currentPreset;
watch(currentPreset, (newVal, oldVal) => {
    presetSelectorRef.value.selectTabByName(newVal);
});

function handlePresetChange(tab) {
    // Xả lần ghi preset cũ đang chờ trước khi đổi sang preset khác,
    // không thì lựa chọn vừa bấm sẽ mất khỏi preset cũ.
    flushPresetSave();
    iManager.setCurrentPreset(tab);
}

// Selections live in the shared set (helper/SelectedMods): cards that are
// scrolled out of view are not in the DOM, so reading .mod-item elements
// would silently drop them from presets, Apply, and batch-set-character.
const selectedModIds = () => [...selectedModIdSet];
// Id các mod chọn làm hàng loạt (Ctrl+bấm, viền xanh biển).
const batchSelectedModIds = () => [...batchSelectedModIdSet];
const selectedModNames = () => [...selectedModIdSet].map(id => iManager.data.modList.find(mod => mod.id === id)?.name).filter(Boolean);


// Ghi preset dồn: mỗi lần bấm chọn/bỏ mod trước đây ghi lại toàn bộ file
// preset ngay — bấm lia lịa là ghi file lia lịa. Giờ chờ 500ms sau lần bấm
// cuối mới ghi 1 lần. Lần ghi đang chờ được xả ngay khi đổi preset hoặc
// đóng cửa sổ để không mất lựa chọn.
let savePresetTimer = null;
function flushPresetSave() {
    if (savePresetTimer) {
        clearTimeout(savePresetTimer);
        savePresetTimer = null;
        writePresetNow();
    }
}
function writePresetNow() {
    // Preset Mặc định không có file riêng: lựa chọn của nó lưu vào config.
    if (currentPreset.value == 'default') {
        iManager.saveDefaultPreset(selectedModIds());
        return;
    }
    //debug
    console.log('save preset', currentPreset.value, selectedModIds());
    iManager.savePresetByModIds(currentPreset.value, selectedModIds());
}
function savePreset() {
    if (savePresetTimer) {
        clearTimeout(savePresetTimer);
    }
    savePresetTimer = setTimeout(() => {
        savePresetTimer = null;
        writePresetNow();
    }, 500);
}

// Xả lần ghi đang chờ khi đóng cửa sổ (ghi file là đồng bộ nên kịp xong
// trước khi cửa sổ đóng).
window.addEventListener('beforeunload', flushPresetSave);
onUnmounted(() => {
    window.removeEventListener('beforeunload', flushPresetSave);
    document.removeEventListener('click', handleDocumentClickForViewPanel);
    if (gridResizeObserver) gridResizeObserver.disconnect();
});

const presetSelectorRef = useTemplateRef('presetSelectorRef');
const modCardManagerRef = useTemplateRef('modCardManagerRef');
const characterListRef = useTemplateRef('characterListRef');

// Bấm tên nhân vật trong danh sách dọc: lọc lưới mod theo nhân vật đó
// (giống hệt bấm chip nhân vật cũ).
const handleCharacterListChange = (character) => {
    modCardManagerRef.value?.selectCharacter(character);
};

// Gõ ô tìm kiếm ở đầu danh sách nhân vật: lọc theo tên nhân vật
// (khớp đầu tên, đúng 1 nhân vật mới lọc — luật ở filteredMods).
const handleCharacterSearch = (text) => {
    modCardManagerRef.value?.applySearch(text);
};

// Nút "Xóa bộ lọc" trên màn hình trống (modCardManager phát
// 'filtersCleared'): ô tìm kiếm trong characterList cũng phải xóa chữ
// — watcher currentCharacter ở đó chỉ chạy khi nhân vật ĐỔI, mà lúc gõ
// tìm không ra mod nào nhân vật vẫn đang là Tất cả nên không đổi, ô
// tìm sẽ giữ chữ cũ trong khi lưới đã về đủ mod.
const handleFiltersCleared = () => {
    characterListRef.value?.clearSearchInput();
};

//#endregion

//-=========================== apply button ===========================
const applying = ref(false);
const applyDone = ref(0);
const applyTotal = ref(0);

//-============================= tiến độ tải mod lúc mở app ==============================
// ModLoader bắn sự kiện loadModsProgress sau mỗi khối 10 mod (xem
// core/ModLoader.ts): hiện dòng "Đang tải mod X/Y..." ngay chỗ thanh
// tiến độ lúc Apply. Tải xong (done >= total) thì tự ẩn.
const loadingMods = ref(false);
const loadDone = ref(0);
const loadTotal = ref(0);
function handleLoadModsProgress({ done, total }) {
    loadDone.value = done;
    loadTotal.value = total;
    loadingMods.value = total > 0 && done < total;
}

// Khung tiến độ dùng chung cho Apply + tải mod: đang áp thì hiện tiến
// độ áp, không thì hiện tiến độ tải.
const progressText = computed(() => applying.value
    ? t('apply.progress', { done: applyDone.value, total: applyTotal.value })
    : t('load.progress', { done: loadDone.value, total: loadTotal.value }));
const progressPercent = computed(() => {
    const total = applying.value ? applyTotal.value : loadTotal.value;
    const done = applying.value ? applyDone.value : loadDone.value;
    return total > 0 ? Math.round(done / total * 100) : 0;
});

// Bảng tự đóng khi dòng tiến độ hiện (đang tải mod / đang Apply): bảng
// mở thì chiếm khoảng giữa thanh dưới — đúng chỗ dòng tiến độ — nên
// đóng bảng để dòng tiến độ luôn thấy được (1.5.26). Đóng TỨC THÌ
// (tắt hiệu ứng trượt 0,25s): tải/áp với ít mod xong rất nhanh, trượt
// từ từ thì dòng tiến độ đã biến mất trước khi bảng co xong, mà lúc
// trượt bảng vẫn che nửa trái dòng tiến độ.
watch(() => applying.value || loadingMods.value, (visible) => {
    if (visible) {
        viewPanelNoTransition.value = true;
        viewPanelOpen.value = false;
    }
});

// Tập mod đang thật sự bật trong game (quét thư mục đích — xem
// IManager.scanAppliedModIds). Khác với lựa chọn hiện tại thì nút Apply
// nhấp nháy nhẹ nhắc bấm (Đạt dặn 22/11). Quét lại khi danh sách mod
// đổi (mở app, quét lại, thêm/xóa mod) và sau mỗi lần Apply. Id đã áp
// mà mod không còn trong danh sách thì bỏ qua lúc so (mod vừa xóa).
const appliedModIds = ref(new Set());
const refreshApplied = () => {
    appliedModIds.value = new Set(iManager.scanAppliedModIds());
};
// Mod lệch nhau giữa lựa chọn và tập đang áp (cả 2 chiều: chọn mà chưa
// áp + áp mà không còn chọn). Cả 2 bên đều lọc id cũ không còn trong
// danh sách (id của mod đã xóa) — không lọc thì Apply xong vẫn nháy oan.
const unappliedModIds = computed(() => {
    const current = new Set((iManager.data.modList || []).map(m => m.id));
    const applied = new Set([...appliedModIds.value].filter(id => current.has(id)));
    const selected = new Set([...selectedModIdSet].filter(id => current.has(id)));
    const diff = [];
    for (const id of selected) if (!applied.has(id)) diff.push(id);
    for (const id of applied) if (!selected.has(id)) diff.push(id);
    return diff;
});
const hasUnappliedChanges = computed(() => unappliedModIds.value.length > 0);
// Rê chuột lên nút Apply thì thấy còn mod nào chưa áp (Đạt hỏi 22/11
// "apply rồi vẫn nháy" — đọc tên là biết cái nào lệch). Tối đa 5 tên,
// còn lại ghi số lượng.
const applyButtonTitle = computed(() => {
    const diff = unappliedModIds.value;
    if (diff.length === 0) return '';
    const names = new Map((iManager.data.modList || []).map(m => [m.id, m.name]));
    const shown = diff.slice(0, 5).map(id => names.get(id) || id);
    const extra = diff.length - shown.length;
    const list = shown.join(', ') + (extra > 0 ? `, … (+${extra})` : '');
    return t('buttons.applyDirty', { count: diff.length, names: list });
});

// Phần áp dụng thật (tách riêng để nút Apply và hộp cảnh báo cùng gọi).
async function runApply() {
    applying.value = true;
    applyDone.value = 0;
    applyTotal.value = 0;
    try {
        await iManager.applyMods(selectedModIds(), (done, total) => {
            applyDone.value = done;
            applyTotal.value = total;
        });
        console.log('apply success', selectedModIds());
    } finally {
        applying.value = false;
    }
    // Áp xong thì quét lại tập đã áp (kể cả khi có mod áp lỗi — quét
    // đĩa mới biết chắc mod nào thật sự bật).
    refreshApplied();
}

// Nút hoàn tác lựa chọn kiểu Ctrl+Z (Đạt dặn 21/11): chỉ hoàn tác
// CHỌN/BỎ CHỌN (vàng + xanh), không hoàn tác Apply. Bấm khi hết lịch
// sử thì không làm gì (nút đã mờ đi, phòng khi bấm lọt).
function handleUndoButtonClicked() {
    if (!canUndoSelection.value) return;
    undoSelection(iManager.data.modList || []);
}

async function handleApplyButtonClicked() {
    if (applying.value) {
        return;
    }
    // Công tắc cảnh báo mod trùng nhau (Đạt dặn 23/11, mặc định TẮT):
    // tắt thì áp dụng thẳng, không quét trùng; bật thì giữ hành vi cũ
    // (có trùng thì hiện hộp hỏi trước).
    if (!iManager.config.showConflictWarning) {
        await runApply();
        return;
    }
    // Cảnh báo mod đụng nhau: quét các mod đang bật, nếu 2 mod cùng thay
    // 1 thứ của game thì hỏi trước khi áp dụng. Kiểm tra lỗi thì bỏ qua
    // lặng, không chặn Apply.
    let conflicts = [];
    try {
        const selectedMods = (iManager.data.modList || []).filter(m => selectedModIdSet.has(m.id));
        conflicts = await checkConflicts(selectedMods);
    } catch (e) {
        console.error('conflict check failed, applying anyway', e);
    }
    if (conflicts.length === 0) {
        await runApply();
        return;
    }
    const dialog = document.getElementById('dialog-confirm-conflict');
    if (!dialog) {
        // Hộp cảnh báo không có (lỗi lạ): áp dụng thẳng, không chặn user.
        await runApply();
        return;
    }
    // Có đụng nhau: ghi danh sách cho hộp đọc, rồi chờ người dùng chọn.
    // Bấm "Vẫn áp dụng" thì hộp bắn sự kiện applyConflictsConfirmed;
    // bấm Hủy thì hộp đóng, bộ nghe được gỡ để lần bấm Apply sau không
    // bị chạy 2 lần.
    iManager.temp.pendingConflicts = conflicts;
    let confirmed = false;
    const onConfirmed = async () => {
        confirmed = true;
        await EventSystem.off(EventType.applyConflictsConfirmed, onConfirmed);
        await runApply();
    };
    const onDismiss = async () => {
        dialog.removeEventListener('dismiss', onDismiss);
        if (!confirmed) {
            await EventSystem.off(EventType.applyConflictsConfirmed, onConfirmed);
        }
    };
    dialog.addEventListener('dismiss', onDismiss);
    await EventSystem.on(EventType.applyConflictsConfirmed, onConfirmed);
    DialogHelper.showDialog(DialogID.dialogConfirmConflict);
}

EventSystem.on('toggledMod', (mod) => {
    //debug
    console.log('toggled mod', mod.name);
    savePreset();
});
</script>


<style scoped>
/* Menu bám nút gốc trình duyệt: nút là mỏ neo, bảng nằm phía trên nút,
   căn mép trái theo nút, hết chỗ phía trên thì tự lật xuống dưới. */
.batch-anchor-btn {
    anchor-name: --batch-btn;
}
#batch-panel {
    inset: auto;
    margin: 0 0 8px 0;
    position-anchor: --batch-btn;
    position-area: block-start span-inline-end;
    position-try-fallbacks: flip-block;
}
#mod-card-manager {
    height: calc(100% - 20px);
}

#test {
    background-color: red;
    cursor: pointer;
    margin: 10px;
    /* border-radius: 0 80px 20px 0px;
    transform: skew(-20deg); */
}

.main-container {
    position: relative;
    display: flex;
    height: calc(100% - 60px);
    width: 100%;
    flex-direction: row;
    align-items: stretch;
    justify-content: flex-start;
}

/* Cột trái: khung preset ngắn (vừa đủ số preset) + danh sách nhân vật
   dọc chiếm phần còn lại. */
/* Cột trái: 226px = đúng tổng rộng khung preset (rộng 200 + đệm
   10px mỗi bên + viền 3px mỗi bên của OO-box). Để 200px thì khung
   preset lòi ra 26px sang phải, đụng vào khung lưới mod (Đạt báo
   21/11 trên bản test6). Cao calc(100% + 6px) để đáy khung danh sách
   thẳng đáy khung lưới: khung lưới (manager) cao hơn khung chứa 6px
   vì viền 3px×2 của nó lòi ra ngoài (height:100% content-box của app
   gốc) — để 100% thì đáy danh sách vẫn cao hơn đáy lưới 6px.
   Để calc(100% - 20px) như khung preset gốc thì đáy danh sách cao
   hơn đáy lưới tới 26px, trông lệch khung (Đạt báo 21/11). */
/* Nhãn "Preset" trên đầu khung preset (thay mũi tên trang trí):
   chữ đậm, cỡ như tiêu đề "Characters" của danh sách nhân vật. */
.preset-title {
    font-weight: bolder;
    font-size: 16px;
}

.left-column {
    display: flex;
    flex-direction: column;
    width: 226px;
    flex-shrink: 0;
    height: calc(100% + 6px);
}

.zoom-label {
    min-width: 44px;
    text-align: center;
    color: var(--s-color-on-surface-variant);
    font-size: 14px;
    align-self: center;
}

/* Chữ nút Refresh/Undo về bậc S (14px): chữ trong nút đang là 16px
   của Sober × 0.93em của .font-hongmeng = 14.88px. Nút Undo chưa có
   trong nhánh này (PR #92) nhưng ghi sẵn selector để gộp vào là đúng
   thang luôn. */
#refresh-button p, #undo-button p {
    font-size: 14px;
}

/* Viên con nhộng chuyển kiểu thẻ (Dọc/Ngang), ở đầu trái thanh dưới
   (Đạt dặn 20/11). Kiểu đang chọn nền vàng như nút MOD; kiểu còn lại
   nền trong suốt. Cao 40px bằng nút phóng to. */
/* Nút Dọc/Ngang dùng component sectionSelector (kiểu dáng nằm trong
   component đó); chỉ giữ cho nút không bị thanh dưới co lại. */
#layout-capsule {
    flex-shrink: 0;
}

/* Nút chuyển đổi ảnh gốc / ảnh thu nhỏ: tròn 40px như nút zoom, đang
   hiện ảnh gốc thì nền vàng như nút kiểu thẻ đang chọn. */
.full-image-button {
    width: 40px;
    height: 40px;
    box-sizing: border-box;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    background-color: var(--s-color-surface-container-low);
    border: 1px solid var(--s-color-outline-variant);
    border-radius: 50%;
    color: var(--s-color-on-surface);
    cursor: pointer;
}
.full-image-button.active {
    background-color: var(--s-color-primary);
    color: var(--s-color-on-primary);
}
.full-image-button svg {
    width: 24px;
    height: 24px;
    fill: currentColor;
}

.bottom {
    position: absolute;
    height: 60px;
    width: 100vw;
    bottom: -10px;
    /* background-color: var(--s-color-primary); */
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.bottom-left {
    display: flex;
    align-items: center;
    gap: 8px;
}

/* Neo cho bảng tùy chọn hiển thị (1.5.26): nút mở bảng + bảng xếp
   thành 1 hàng ngang trong thanh dưới, bảng nằm ngay sau nút. */
.view-panel-anchor {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    /* Neo cho bảng lớp nổi (position absolute của .view-panel). */
    position: relative;
}

/* Bảng mở ngang (1.5.26): 4 nút xem thẻ xếp thành 1 hàng ngang, nằm
   GỌN TRONG hàng thanh dưới (cao 60px), KHÔNG trồi lên chạm khung thẻ
   mod (Đạt sửa 23/11). Từ 1.5.30 test2 bảng là LỚP NỔI THẬT SỰ
   (position absolute, Đạt chọn 24/11): mở ra không đẩy bố cục thanh
   dưới nữa nên dòng số liệu đứng yên đúng giữa mọi lúc — trước đây
   bảng nằm trong luồng (in-flow) nên mở ra làm khung giữa co lại,
   số liệu nhảy ~265px sang phải ở màn 1280. Bảng neo vào nút mở
   (left = mép phải nút + 8px), căn giữa dọc theo nút. z-index 10:
   cao hơn dòng số liệu (5) nên màn hẹp bảng phủ lên số liệu lúc mở
   (Đạt đã biết và chấp nhận khi chọn kiểu này); màn rộng bảng không
   chạm tới số liệu. Đóng thì co về rộng 0 + đệm ngang/viền về 0 (chỉ
   max-width: 0 vẫn để lại 28px đệm+viền — probe 23/11 đo ra).
   Nền đen tuyền + viền + bóng như bảng thao tác hàng loạt (Đạt dặn
   20/11: không dùng surface-container trong suốt, không dùng
   surface-container-low trùng màu nút). Nút trong bảng flex-shrink: 0
   để lúc thu/phóng nút bị cắt dần chứ không bị bóp méo. */
.view-panel {
    display: flex;
    align-items: center;
    gap: 8px;
    background-color: #000000;
    border: 2px solid var(--s-color-outline-variant);
    border-radius: 12px;
    padding: 2px 0;
    border-width: 0;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
    box-sizing: border-box;
    white-space: nowrap;
    flex-shrink: 0;
    min-width: 0;
    max-width: 0;
    opacity: 0;
    overflow: hidden;
    pointer-events: none;
    /* Lớp nổi: ra khỏi luồng bố cục, neo vào nút mở bảng. */
    position: absolute;
    left: calc(100% + 8px);
    top: 50%;
    transform: translateY(-50%);
    z-index: 10;
    transition: max-width 0.25s ease, opacity 0.2s ease, padding 0.25s ease, border-width 0.25s ease;
}

.view-panel.open {
    max-width: 560px;
    opacity: 1;
    pointer-events: auto;
    padding: 2px 12px;
    border-width: 2px;
}

/* Đóng tức thì khi dòng tiến độ hiện (xem watcher): bảng biến mất
   ngay trong khung vẽ đó, không trượt 0,25s che dòng tiến độ. */
.view-panel.no-transition {
    transition: none;
}

.view-panel > * {
    flex-shrink: 0;
}

.bottom-center {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    min-width: 0;
}

/* Dòng số liệu neo tuyệt đối vào giữa thanh dưới (1.5.30 test2, Đạt
   dặn 24/11: để ở giữa và giữ nguyên, không bị ảnh hưởng bởi lớp nổi
   của bảng tùy chọn). Bảng giờ là lớp nổi thật sự (position absolute,
   ra khỏi luồng bố cục) nên mở/đóng bảng không làm bố cục thanh đổi —
   số liệu đứng yên đúng giữa mọi lúc, mọi cỡ màn hình. Chữ luôn là
   dạng đầy đủ, không đổi khi mở/đóng bảng (Đạt dặn 24/11: cứ để
   nguyên chữ). z-index 5: thấp
   hơn bảng (10) nên màn hẹp bảng phủ lên số liệu lúc mở (Đạt đã biết
   và chấp nhận khi chọn kiểu lớp nổi). */
.mod-stats {
    font-size: 14px;
    color: var(--s-color-on-surface-variant);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    z-index: 5;
}

.bottom-right {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    /* Khoảng cách batch - Refresh - Apply (Refresh chuyển sang đây
       20/11; trước đây chỉ có batch + Apply, Apply đã có margin
       riêng nên không cần gap). */
    gap: 8px;
}

#apply-button {
    padding: 0 60px;
    margin: 0 40px;
    font-size: 20px;

    color: var(--s-color-dark-surface);
}

/* Nút Apply trôi màu cam-vàng khi còn thay đổi chưa áp (Đạt chọn
   24/11: bản cam tĩnh trước, rồi thêm hiệu ứng trôi như vàng-xanh).
   Nhịp y hệt hiệu ứng gốc của colorManager: trôi 2 giây + nghỉ nửa
   giây mỗi chiều (chu kỳ 5 giây). Animation thắng được màu inline mà
   colorManager ghi lúc chạy nên không cần !important; hết thay đổi
   chưa áp thì class gỡ ra, hiệu ứng dừng, màu vàng-xanh trở lại. */
@keyframes apply-orange-shift {
    0%, 10% {
        background-color: #FF9800;
    }

    50%, 60% {
        background-color: #F2D900;
    }

    100% {
        background-color: #FF9800;
    }
}

#apply-button.has-unapplied {
    animation: apply-orange-shift 5s ease-in-out infinite;
}

.apply-progress {
    display: flex;
    flex-direction: column;
    justify-content: center;
    width: 260px;
    margin-right: 10px;
}

.apply-progress-text {
    font-size: 14px;
    color: var(--s-color-on-surface);
    margin-bottom: 6px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.apply-progress-bar {
    height: 6px;
    background: var(--s-color-surface-container-high);
    border-radius: 3px;
    overflow: hidden;
}

.apply-progress-fill {
    height: 100%;
    background: var(--s-color-primary);
    transition: width 0.15s;
}
</style>
